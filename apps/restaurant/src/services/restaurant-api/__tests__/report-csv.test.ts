import test from "node:test";
import assert from "node:assert/strict";
import { orderCsv, prepareOrderCsv } from "../../../features/reports/csv";
import { orderMetrics } from "../../../features/reports/orderMetrics";
import { reportDays } from "../reports";
import { reportOrders } from "../../../mocks/reports";
import { createFixtures } from "../../../mocks/fixtures";
test("order metrics preserve statuses and payment methods and only count settled GMV", () => {
  const base = reportOrders(createFixtures().orders.slice(0, 5))[0]!;
  const rows = [
    {
      ...base,
      id: "1",
      status: "DELIVERED",
      paymentStatus: "PAID",
      totalAmount: 50,
      paymentMethod: "WALLET",
      orderTime: "2026-12-21T17:00:00Z",
    },
    {
      ...base,
      id: "2",
      status: "DELIVERED",
      paymentStatus: "PENDING",
      totalAmount: 90,
      paymentMethod: "cod",
      orderTime: "2026-12-21T16:59:59Z",
    },
    {
      ...base,
      id: "3",
      status: "CANCELLED",
      paymentStatus: "PAID",
      totalAmount: 90,
    },
    {
      ...base,
      id: "4",
      status: "REJECTED",
      paymentStatus: "PAID",
      totalAmount: 90,
    },
    {
      ...base,
      id: "5",
      status: "FUTURE",
      paymentMethod: "FUTURE_PAY",
      totalAmount: 90,
    },
  ];
  const metrics = orderMetrics(rows);
  assert.equal(metrics.total, 5);
  assert.equal(metrics.delivered, 2);
  assert.equal(metrics.cancelled, 2);
  assert.equal(metrics.gmv, 50);
  assert.equal(metrics.hours[0]!.count, 1);
  assert.equal(metrics.hours[23]!.count, 1);
  assert.ok(metrics.methods.some((row) => row.label === "cod"));
  assert.ok(metrics.methods.some((row) => row.label === "FUTURE_PAY"));
  assert.equal(orderMetrics([]).gmv, 0);
});
test("CSV is BOM UTF-8, escaped, formula guarded, bounded and keeps raw status/money", () => {
  const base = reportOrders(createFixtures().orders)[0]!;
  const row = {
    ...base,
    customerName: '  =SUM(1,2) "Quán"\nA',
    customerPhone: "+84900000000",
    status: "REJECTED",
    totalAmount: -12,
    cancellationReason: "\u200b@command",
  };
  const csv = orderCsv([row]);
  assert.deepEqual([...Buffer.from(csv).subarray(0, 3)], [239, 187, 191]);
  assert.ok(csv.includes('"\'  =SUM(1,2) ""Quán""\nA"'));
  assert.ok(csv.includes('"\'+84900000000"'));
  assert.ok(csv.includes('"REJECTED"'));
  assert.ok(csv.includes('"-12"'));
  assert.ok(csv.endsWith("\r\n"));
  assert.throws(() => orderCsv([base, base]));
  assert.throws(() =>
    orderCsv(
      Array.from({ length: 501 }, (_, index) => ({
        ...base,
        id: String(index + 1),
      })),
    ),
  );
  assert.doesNotThrow(() =>
    orderCsv(
      Array.from({ length: 500 }, (_, index) => ({
        ...base,
        id: String(index + 1),
      })),
    ),
  );
  assert.equal(orderCsv([]).split("\r\n").length, 2);
});
test("CSV reads the report API after validating dates and suppresses stale-account results", async () => {
  let calls = 0,
    current = true;
  const read = async () => {
    calls++;
    return reportOrders(createFixtures().orders.slice(0, 5));
  };
  await assert.rejects(
    prepareOrderCsv(
      reportDays("2026-12-01", "2027-01-01"),
      read,
      () => current,
    ),
  );
  assert.equal(calls, 0);
  const csv = await prepareOrderCsv(
    reportDays("2026-12-22", "2026-12-22"),
    read,
    () => current,
  );
  assert.ok(csv.includes("1001"));
  assert.equal(calls, 1);
  await assert.rejects(
    prepareOrderCsv(
      reportDays("2026-12-22", "2026-12-22"),
      async () => {
        current = false;
        return read();
      },
      () => current,
    ),
  );
  assert.equal(calls, 2);
  await assert.rejects(
    prepareOrderCsv(reportDays("2026-12-23", "2026-12-23"), read, () => true),
  );
});
