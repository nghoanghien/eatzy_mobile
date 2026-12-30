import assert from "node:assert/strict";
import { test } from "node:test";
import { createDriverMock } from "../driverMock";

const ACTIVE =
  "(orderStatus~'PREPARING' or orderStatus~'DRIVER_ASSIGNED' or orderStatus~'READY' or orderStatus~'PICKED_UP' or orderStatus~'ARRIVED') and requestKey is not null";

function start() {
  let now = Date.parse("2026-12-27T05:00:00Z");
  const call = createDriverMock(() => now);
  const ask = (url: string, method = "GET", data?: any, params?: any) =>
    (call(`/api/v1${url}`, method, data, params) as any).data;
  return {
    ask,
    wait: (seconds: number) => (now += seconds * 1000),
    current: () => ask("/orders/my-driver", "GET", undefined, { filter: ACTIVE }).result[0],
  };
}
const isRefused = (status: number) => (error: any) => error.response.status === status;

test("an order goes through all its states, and is paid at the end", () => {
  const { ask, wait, current } = start();
  const total = ask("/earnings/driver/3/total").totalEarnings;
  assert.equal(current(), undefined);
  ask("/driver-profiles/go-online", "POST");
  assert.equal(current(), undefined);
  wait(10);
  const offer = current();
  assert.equal(offer.orderStatus, "PREPARING");
  assert.ok(offer.assignedAt && offer.driverOfferExpiresAt);

  const go = (action: string) => ask(`/orders/${offer.id}/driver/${action}`, "PATCH");
  assert.throws(() => go("picked-up"), isRefused(400));
  go("accept");
  assert.equal(current().orderStatus, "DRIVER_ASSIGNED");
  assert.equal(current().assignedAt, null);
  assert.throws(() => go("picked-up"), isRefused(400));
  assert.throws(() => ask("/driver-profiles/go-offline", "POST"), isRefused(400));
  assert.equal(ask("/driver-profiles/my-profile/status").status, "BUSY");
  wait(13);
  assert.equal(current().orderStatus, "READY");
  go("picked-up");
  assert.equal(current().orderStatus, "PICKED_UP");
  go("arrived");
  go("delivered");
  assert.equal(current(), undefined);
  assert.equal(ask(`/orders/${offer.id}`).orderStatus, "DELIVERED");
  assert.equal(ask("/earnings/driver/3/total").totalEarnings, total + offer.driverNetEarning);
  assert.equal(ask("/wallet-transactions/my-transactions").result[0].order.id, offer.id);
  assert.equal(ask("/driver-profiles/my-profile/status").status, "AVAILABLE");
});

test("a skipped offer is followed by another, and no answer counts as a yes", () => {
  const { ask, wait, current } = start();
  ask("/driver-profiles/go-online", "POST");
  wait(10);
  const { id } = current();
  ask(`/orders/${id}/driver/reject`, "PATCH");
  assert.equal(current(), undefined);
  wait(15);
  const next = current();
  assert.notEqual(next.id, id);
  wait(31);
  assert.equal(current().orderStatus, "DRIVER_ASSIGNED");
});

test("without auto-accept an offer that ran out is gone, and the driver is offline", () => {
  const { ask, wait, current } = start();
  const { id, autoAccept } = ask("/driver-profiles/my-profile");
  assert.equal(autoAccept, true);
  ask("/driver-profiles", "PUT", { id, autoAccept: false });
  ask("/driver-profiles/go-online", "POST");
  wait(10);
  assert.ok(current());
  wait(31);
  assert.equal(current(), undefined);
  assert.equal(ask("/driver-profiles/my-profile/status").status, "OFFLINE");
});

test("the wallet never goes below zero and the history can be searched", () => {
  const { ask } = start();
  const { result, meta } = ask("/wallet-transactions/my-transactions", "GET", undefined, { size: 200 });
  assert.equal(result.length, meta.total);
  assert.ok(result.every(({ balanceAfter }: any) => balanceAfter > 0));
  const off = ask("/orders/my-driver", "GET", undefined, { filter: "orderStatus:'CANCELLED'", size: 50 });
  assert.ok(off.meta.total > 1);
  const { name } = off.result[0].restaurant;
  const found = ask("/orders/my-driver", "GET", undefined, {
    filter: `(orderStatus:'CANCELLED') and (restaurantNameSnapshot ~~ '${name}' or deliveryAddress ~~ '${name}')`,
  });
  assert.ok(found.meta.total >= 1);
});

test("papers wait for a review, and an old version of them is refused", () => {
  const { ask } = start();
  const profile = ask("/driver-profiles/my-profile");
  const send = (expectedVersion: number | null) =>
    ask(`/driver-profiles/${profile.id}/kyc-revisions`, "POST", {
      baseRevisionNumber: 1,
      expectedVersion,
      documents: { bank_name: "ACB" },
    });
  const { kycRevisionState, bank_name } = send(null);
  assert.equal(kycRevisionState.pendingRevision.documents.bank_name, "ACB");
  assert.equal(bank_name, profile.bank_name);
  assert.throws(() => send(null), isRefused(409));
  send(1);
  assert.equal(ask(`/driver-profiles/${profile.id}/kyc-revisions`).meta.total, 2);
});

test("a driver can top up the wallet", () => {
  const { ask, wait } = start();
  const before = ask("/wallets/my-wallet").balance;
  const { id } = ask("/payment/sepay/top-ups", "POST", { amount: 500_000 });
  wait(30);
  assert.equal(ask(`/payment/sepay/top-ups/${id}`).status, "PAID");
  assert.equal(ask("/wallets/my-wallet").balance, before + 500_000);
  assert.equal(ask("/wallet-transactions/my-transactions").result[0].transactionType, "DEPOSIT");
});

test("a new driver applies, sends one paper again and is approved", () => {
  let now = Date.parse("2026-12-27T05:00:00Z");
  let email: string | undefined;
  const call = createDriverMock(
    () => now,
    undefined,
    () => email,
  );
  const ask = (url: string, method = "GET", data?: any) => (call(`/api/v1${url}`, method, data) as any).data;
  assert.equal(call("/api/v1/auth/login", "POST", { username: "driver@eatzy.vn" }), undefined);
  assert.equal(ask("/auth/login", "POST", { username: "new@example.test" }).user.role.name, "DRIVER");
  email = "new@example.test";
  assert.throws(() => ask("/driver-profiles/my-profile"), /^Error: No driver profile found/);

  const user = { id: 3, name: "An", phoneNumber: "0901234567", address: "1 Lê Lợi" };
  ask("/driver-profiles", "POST", { user, vehicle_brand: "Honda", national_id_front: "file:///a.jpg" });
  assert.throws(() => ask("/driver-profiles", "POST", { user }), isRefused(400));
  const { id, ...waiting } = ask("/driver-profiles/my-profile");
  assert.equal(waiting.driver_license_status, "PENDING");
  assert.doesNotMatch(waiting.national_id_front, /^file:/);

  now += 13_000;
  assert.equal(ask("/driver-profiles/my-profile").driver_license_status, "REJECTED");
  ask("/driver-profiles", "PUT", { id, driver_license_image: "file:///b.jpg" });
  assert.equal(ask("/driver-profiles/my-profile").driver_license_status, "PENDING");
  now += 13_000;
  const driver = ask("/driver-profiles/my-profile");
  assert.equal(driver.kycEligible, true);
  assert.equal(driver.user.name, "An");
  ask("/driver-profiles/go-online", "POST");
  assert.equal(ask("/driver-profiles/my-profile/status").status, "AVAILABLE");
});
