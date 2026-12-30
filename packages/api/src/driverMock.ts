import { createAdminSeed } from "@repo/mock";
import type { InboxItem } from "@repo/types/restaurant-contract/notifications";
import type {
  DriverKycRevision,
  DriverKycState,
  DriverProfile,
  OrderResponse,
  WalletTransactionResponse,
} from "@repo/types";
import { createApplicantMock } from "./applicantMock";
import { answer, documentsOf, find, nextId, pageOf, queryOf, refuse, sent, type Data, type Params } from "./mockTools";
import { createTopUpMock } from "./topUpMock";

/** Time to answer an offer. Then it is accepted, or it goes to another driver when auto-accept is off. */
const OFFER_MS = 30_000;
/** From going online to the first offer. */
const FIRST_OFFER_MS = 9_000;
/** From one order to the next offer. */
const NEXT_OFFER_MS = 14_000;
/** The store still needs that long once the driver is on the way. */
const COOKING_MS = 12_000;
const HOUR = 3_600_000;
const ME = { id: 3, name: "Lê Hoàng Phúc", email: "driver@eatzy.vn", phoneNumber: "0923456789" };
/** Where the driver waits, in the middle of the city. */
export const SAMPLE_DRIVER_PLACE = { latitude: 10.7721, longitude: 106.6983 };

type StepOf = Record<string, { from: string[]; to: string }>;
const STEPS: StepOf = {
  "picked-up": { from: ["READY"], to: "PICKED_UP" },
  arrived: { from: ["PICKED_UP"], to: "ARRIVED" },
  delivered: { from: ["ARRIVED"], to: "DELIVERED" },
};

/**
 * The backend as one driver sees it, for the mock mode. While the driver is online, orders come in one after the other
 * and go through all their states. Any other address than the one of the sample driver is somebody who still has to
 * apply.
 */
export function createDriverMock(
  clock: () => number = Date.now,
  onAccepted?: (order: OrderResponse) => void,
  readEmail: () => string | undefined = () => undefined,
) {
  const seed = createAdminSeed(clock());
  const iso = (time: number) => new Date(time).toISOString();

  const { createdAt: _createdAt, ...papers } = seed.drivers[1]!;
  const driver: DriverProfile = {
    ...papers,
    user: { ...papers.user, ...ME, gender: "MALE", age: 28, address: "123 Lê Lợi, Quận 1, TP. Hồ Chí Minh" },
    status: "OFFLINE",
    codLimit: 2_000_000,
    completedTrips: 128,
    autoAccept: true,
    averageRating: 4.9,
    bank_account_holder: "LE HOANG PHUC",
    kycEligible: true,
    kycRevisionState: { activeRevisionNumber: 1, legacyApproved: false, pendingRevision: null },
  };
  const applicant = createApplicantMock({
    id: ME.id,
    clock,
    readEmail: () => (readEmail() === ME.email ? undefined : readEmail()),
    papers: { ...driver },
    onApproved: (approved) => Object.assign(driver, approved),
  });
  let revisions: DriverKycRevision[] = [
    {
      id: 1,
      driverProfileId: driver.id,
      revisionNumber: 1,
      baseRevisionId: null,
      lockVersion: 1,
      status: "APPROVED",
      documents: documentsOf(driver),
      submittedBy: ME.id,
      submittedAt: iso(clock() - 76 * 24 * HOUR),
      reviewedBy: 4,
      reviewedAt: iso(clock() - 75 * 24 * HOUR),
      reason: null,
      reviewSource: "MANUAL",
    },
  ];

  /** An order of the sample data, with this driver and with places on the map. */
  const mine = (order: OrderResponse, at: number): OrderResponse => {
    const store = seed.restaurants.find(({ id }) => id === order.restaurant.id);
    // All around the driver, some nearer than others
    const angle = at * 2.4;
    const far = 0.008 + (at % 5) * 0.003;
    return {
      ...order,
      restaurant: {
        ...order.restaurant,
        latitude: SAMPLE_DRIVER_PLACE.latitude + Math.sin(angle) * 0.011,
        longitude: SAMPLE_DRIVER_PLACE.longitude + Math.cos(angle) * 0.011,
        averageRating: store?.averageRating,
      },
      driver: {
        id: ME.id,
        name: ME.name,
        phoneNumber: ME.phoneNumber,
        avatarUrl: driver.profile_photo,
        vehicleLicensePlate: driver.vehicle_license_plate,
        vehicleDetails: driver.vehicleDetails,
        ...SAMPLE_DRIVER_PLACE,
      },
      deliveryLatitude: SAMPLE_DRIVER_PLACE.latitude + Math.sin(angle + 2) * far,
      deliveryLongitude: SAMPLE_DRIVER_PLACE.longitude + Math.cos(angle + 2) * far,
      totalTripDuration: 14 + (at % 6) * 4,
    };
  };

  const done = seed.orders.filter(({ orderStatus }) => orderStatus === "DELIVERED" || orderStatus === "REJECTED");
  const history = done.slice(0, 64).map((order, at) => {
    const isOff = order.orderStatus === "REJECTED";
    return {
      ...mine(order, at),
      orderStatus: isOff ? "CANCELLED" : "DELIVERED",
      cancellationReason: isOff ? "The customer cancelled the order" : undefined,
      driverNetEarning: isOff ? 0 : order.driverNetEarning,
    };
  });
  const waiting = done.slice(64, 120);
  // Some months of trips for the report of the earnings. The wallet only tells of the last ones
  const older = done.slice(120, 320).map((order, at): OrderResponse => {
    const time = clock() - (6 + at * 0.6) * 24 * HOUR - (at % 7) * HOUR;
    return {
      ...mine(order, at),
      orderStatus: "DELIVERED",
      driverNetEarning: order.driverNetEarning || Math.round(order.deliveryFee * 0.8),
      createdAt: iso(time),
      deliveredAt: iso(time + 35 * 60_000),
    };
  });

  const transactions: WalletTransactionResponse[] = [];
  let balance = 1_250_000;
  const post = (
    transactionType: string,
    amount: number,
    description: string,
    createdAt: string,
    orderId?: number,
    status = "SUCCESS",
  ) => {
    if (status === "SUCCESS") balance += amount;
    transactions.unshift({
      id: 829_100 + transactions.length,
      wallet: { id: 10, user: { id: ME.id, name: ME.name } },
      order: orderId ? { id: orderId } : null,
      amount,
      transactionType,
      description,
      status,
      balanceAfter: balance,
      createdAt,
      transactionDate: createdAt,
    });
  };
  const settle = (order: OrderResponse, at: string) => {
    if (order.paymentMethod === "COD") {
      // The driver holds the cash, and the wallet gives the rest of it to the platform and the store
      const owed = order.totalAmount - (order.driverNetEarning ?? 0);
      post("PAYMENT", -owed, `Cash collected for order #${order.id}`, at, order.id);
    } else post("DELIVERY_EARNING", order.driverNetEarning ?? 0, `Delivery of order #${order.id}`, at, order.id);
  };
  [...history].reverse().forEach((order, at) => {
    const time = order.deliveredAt ?? order.createdAt;
    const next = (minutes: number) => iso(Date.parse(time) + minutes * 60_000);
    if (order.orderStatus === "DELIVERED") settle(order, time);
    else post("REFUND", 15_000, `Compensation for order #${order.id}`, time, order.id);
    if (at % 6 === 4) post("DEPOSIT_VNPAY", 1_000_000, "Wallet top-up through VNPay", next(3));
    if (at % 17 === 9) post("WITHDRAWAL", -500_000, "Withdrawal to the bank", next(4));
    if (at === history.length - 2)
      post("WITHDRAWAL", -800_000, "Withdrawal to the bank", next(2), undefined, "PENDING");
  });

  const topUps = createTopUpMock(clock, (amount, at) => post("DEPOSIT", amount, "Bank transfer top-up", iso(at)));

  const inbox: InboxItem[] = [];
  const tell = (title: string, message: string, at = clock(), orderId?: number, isRead = false) => {
    const id = 5_001 + inbox.length;
    const timestamp = iso(at);
    inbox.unshift({
      id,
      notification: {
        notificationId: id,
        type: orderId ? "ORDER_UPDATE" : "SYSTEM",
        title,
        message,
        timestamp,
        destination: "/user/queue/orders",
        orderId,
      },
      createdAt: timestamp,
      readAt: isRead ? timestamp : null,
    });
  };
  tell("Documents approved", "You can go online and take orders now.", clock() - 75 * 24 * HOUR, undefined, true);
  tell("Weekly summary", "You completed 23 orders last week. Well done!", clock() - 3 * 24 * HOUR, undefined, true);
  tell("Rain this evening", "Expect more orders than usual between 18:00 and 21:00.", clock() - 5 * HOUR);

  /** The order on offer or on the way. */
  let live: OrderResponse | null = null;
  let nextAt = 0;
  let readyAt = 0;
  let count = 0;

  const accept = () => {
    if (!live) return;
    live = { ...live, orderStatus: "DRIVER_ASSIGNED", assignedAt: null, driverOfferExpiresAt: null };
    readyAt = clock() + COOKING_MS;
    driver.status = "BUSY";
    onAccepted?.(live);
  };
  const free = () => {
    live = null;
    nextAt = clock() + NEXT_OFFER_MS;
    driver.status = "AVAILABLE";
  };

  /** What happened since the last question. */
  const catchUp = () => {
    const now = clock();
    if (driver.status === "OFFLINE") return;
    if (!live && now >= nextAt) {
      const order = mine(waiting[count % waiting.length]!, count + 7);
      live = {
        ...order,
        id: 24_900 + count,
        orderStatus: "PREPARING",
        createdAt: iso(now - 4 * 60_000),
        preparingAt: iso(now - 3 * 60_000),
        deliveredAt: undefined,
        assignedAt: iso(now),
        driverOfferExpiresAt: iso(now + OFFER_MS),
      };
      count += 1;
      return;
    }
    if (live?.driverOfferExpiresAt && now >= Date.parse(live.driverOfferExpiresAt)) {
      if (driver.autoAccept !== false) return accept();
      free();
      driver.status = "OFFLINE";
    } else if (live?.orderStatus === "DRIVER_ASSIGNED" && now >= readyAt) live = { ...live, orderStatus: "READY" };
  };

  const ordersOf = () => [...(live ? [live] : []), ...history, ...older];

  function step(id: string, action: string) {
    if (!live || live.id !== Number(id)) refuse(404, "This order is no longer yours.");
    const isOffer = !!live!.assignedAt;
    if (action === "accept" || action === "reject") {
      if (!isOffer) refuse(400, "This order is no longer on offer.");
      const order = live!;
      if (action === "accept") accept();
      else free();
      return answer(live ?? order);
    }
    const { from, to } = STEPS[action]!;
    if (isOffer || !from.includes(live!.orderStatus)) refuse(400, "The order is not ready for this step.");
    const order: OrderResponse = { ...live!, orderStatus: to };
    live = order;
    if (to === "DELIVERED") {
      order.deliveredAt = iso(clock());
      order.paymentStatus = "PAID";
      history.unshift(order as (typeof history)[number]);
      settle(order, order.deliveredAt);
      tell("Order delivered", "Your earnings are in your wallet.", clock(), order.id);
      driver.completedTrips = (driver.completedTrips ?? 0) + 1;
      free();
    }
    return answer(order);
  }

  const goOnline = () => {
    if (driver.kycEligible === false) refuse(400, "Approved valid driver documents required");
    if (driver.status === "OFFLINE") {
      driver.status = "AVAILABLE";
      nextAt = clock() + FIRST_OFFER_MS;
    }
    return answer(driver);
  };
  const goOffline = () => {
    if (live) {
      if (!live.assignedAt) refuse(400, "Driver has an active order reservation");
      live = null;
    }
    driver.status = "OFFLINE";
    return answer(driver);
  };

  const submitPapers = (data: Data) => {
    const state = driver.kycRevisionState as DriverKycState;
    const { pendingRevision } = state;
    if (
      data.baseRevisionNumber !== state.activeRevisionNumber ||
      data.expectedVersion !== (pendingRevision?.lockVersion ?? null)
    )
      refuse(409, "The documents changed in the meantime.");
    const pending: DriverKycRevision = {
      id: pendingRevision?.id ?? nextId(revisions),
      driverProfileId: driver.id,
      revisionNumber: state.activeRevisionNumber + 1,
      baseRevisionId: null,
      lockVersion: (pendingRevision?.lockVersion ?? 0) + 1,
      status: "PENDING",
      documents: { ...(pendingRevision?.documents ?? documentsOf(driver)), ...data.documents },
      submittedBy: ME.id,
      submittedAt: iso(clock()),
      reviewedBy: null,
      reviewedAt: null,
      reason: null,
      reviewSource: "MANUAL",
    };
    revisions = [pending, ...revisions.filter(({ id }) => id !== pending.id)];
    state.pendingRevision = pending;
    return answer(driver);
  };

  const saveProfile = (data: Data) => {
    const { user, id: _id, status: _status, ...rest } = data;
    const known = ["name", "phoneNumber", "gender", "age", "address"];
    Object.assign(driver.user, sent(user ?? {}), sent(Object.fromEntries(known.map((key) => [key, rest[key]]))));
    for (const key of known) delete rest[key];
    Object.assign(driver, sent(rest));
    return answer(driver);
  };

  function serve(url: string, method: string, data: Data, params: Params): unknown {
    const [path = ""] = url.split("?");
    const route = path.replace(/^.*\/api\/v1/, "");
    const at = (pattern: RegExp) => pattern.exec(route)?.slice(1) as string[] | undefined;
    const isGet = method === "GET";
    let match: string[] | undefined;
    catchUp();

    // ---- Somebody who has not been approved yet
    const applied = applicant(route, method, data);
    if (applied !== undefined) return applied;

    // ---- Orders
    if (route === "/orders/my-driver") {
      // The offers are those that hold a request key
      const rows = ordersOf().map((order) => ({ ...order, requestKey: order === live ? "sample" : null }));
      return pageOf(rows, { sort: "createdAt,desc", ...params });
    }
    if ((match = at(/^\/orders\/(\d+)\/driver\/([a-z-]+)$/))) return step(match[0]!, match[1]!);
    if (isGet && (match = at(/^\/orders\/(\d+)$/))) return answer(find(ordersOf(), match[0]));
    if (at(/^\/earnings\/driver\/(\d+)\/total$/)) {
      const total = [...history, ...older].reduce((sum, order) => sum + (order.driverNetEarning ?? 0), 0);
      return answer({ driverId: ME.id, totalEarnings: total });
    }

    // ---- The driver
    if (route === "/driver-profiles/go-online") return goOnline();
    if (route === "/driver-profiles/go-offline") return goOffline();
    if (route === "/driver-profiles/my-profile/status") return answer({ status: driver.status });
    if (route === "/driver-profiles/my-profile") return answer(driver);
    if (at(/^\/driver-profiles\/(\d+)\/kyc-revisions$/)) {
      return isGet ? pageOf(revisions, { ...params, sort: "revisionNumber,desc" }) : submitPapers(data);
    }
    if (route === "/driver-profiles" && method === "PUT") return saveProfile(data);

    // ---- Wallet
    const topUp = topUps.serve(route, method, data);
    if (topUp !== undefined) return topUp;
    if (/^\/wallet/.test(route)) topUps.settle();
    if (route === "/wallets/my-wallet") {
      return answer({ id: 10, balance, user: { id: ME.id, name: ME.name, email: ME.email } });
    }
    if (route === "/wallet-transactions/my-transactions") {
      return pageOf(transactions, { sort: "createdAt,desc", ...params });
    }

    // ---- Notifications
    if (route === "/notifications") return answer({ items: inbox, nextBeforeId: null, hasMore: false });
    if ((match = at(/^\/notifications\/(read-all|\d+\/read)$/))) {
      const id = parseInt(match[0]!, 10);
      for (const item of inbox) if (Number.isNaN(id) || item.id === id) item.readAt ??= iso(clock());
      return answer(null);
    }

    // ---- Pictures: the one that was chosen, still on the phone
    if (route === "/files") {
      const parts = (data as { getParts?: () => { uri?: string }[] }).getParts?.() ?? [];
      return answer({ fileName: parts.find((part) => part.uri)?.uri ?? "", uploadedAt: iso(clock()) });
    }
    return undefined;
  }

  /** `undefined` when it is not something that only a driver sees. */
  return (url: string, method: string, data?: Data, params?: Params): unknown => {
    const found = serve(url, method, data ?? {}, { ...queryOf(url), ...params });
    // A copy, as over the network: the app would not notice a change in a row that it already holds
    return found === undefined ? undefined : JSON.parse(JSON.stringify(found));
  };
}
