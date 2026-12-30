import assert from "node:assert/strict";
import { test } from "node:test";
import { datesOf, dayOf, daysIn, groupsOf, piecesOf, shortSpan, spanName, spansOf, sumOf } from "../spans";

const TODAY = "2026-12-30";
const NONE = { from: TODAY, to: TODAY };
const names = (spans: { from: string; to: string }[]) => spans.map(shortSpan);

test("the last weeks start on Monday, the last months on the first", () => {
  assert.deepEqual(names(spansOf("week", NONE, TODAY, "six")), ["07–13/12", "14–20/12", "21–27/12", "28/12–03/01"]);
  // A Sunday still belongs to the week before
  assert.equal(spansOf("week", NONE, "2026-12-27", "six").at(-1)!.from, "2026-12-21");
  assert.deepEqual(names(spansOf("month", NONE, "2026-02-28", "six")), ["Sep", "Oct", "Nov", "Dec", "Jan", "Feb"]);
  assert.deepEqual(names(spansOf("month", NONE, "2026-02-28", "year")), ["Jan", "Feb"]);
  assert.equal(spansOf("month", NONE, TODAY, "year").length, 12);
  assert.equal(spansOf("month", NONE, "2026-02-28", "six").at(-1)!.to, "2026-02-28");
});

test("a range is one bar, and none of its days is lost in the questions about it", () => {
  const range = { from: "2026-09-01", to: "2026-12-30" };
  assert.deepEqual(spansOf("custom", range, TODAY, "six"), [range]);
  const pieces = piecesOf(range, 31);
  assert.ok(pieces.every((piece) => daysIn(piece) <= 31));
  assert.equal(pieces[0]!.from, range.from);
  assert.equal(pieces.at(-1)!.to, range.to);
  assert.equal(
    pieces.reduce((sum, piece) => sum + daysIn(piece), 0),
    daysIn(range),
  );
});

test("a day is that of Vietnam", () => {
  assert.equal(dayOf("2026-12-29T16:59:59.000Z"), "2026-12-29");
  assert.equal(dayOf("2026-12-29T17:00:00.000Z"), "2026-12-30");
});

test("what is looked at is named", () => {
  assert.equal(spanName("month", { from: "2025-12-01", to: "2025-12-31" }, TODAY), "Dec 2025");
  assert.equal(spanName("week", { from: "2026-12-28", to: "2027-01-03" }, "2027-01-02"), "28/12 – 03/01");
  assert.equal(spanName("custom", { from: "2026-11-01", to: "2026-11-30" }, TODAY), "01/11 – 30/11");
  assert.equal(spanName("custom", { from: "2025-12-30", to: TODAY }, TODAY), "30/12/2025 – 30/12/2026");
  assert.equal(datesOf(NONE), "30/12");
});

test("sums and groups add up, each measure for itself", () => {
  const days = [
    { day: "2026-12-29", amounts: { net: 10, fee: 12 }, orders: 1 },
    { day: "2026-12-30", amounts: { net: 5, fee: 6 }, orders: 2 },
  ];
  assert.deepEqual(sumOf(days, { from: "2026-12-29", to: "2026-12-30" }, "net"), { amount: 15, orders: 3 });
  assert.deepEqual(sumOf(days, NONE, "fee"), { amount: 6, orders: 2 });
  // Orders without any of it do not count
  assert.deepEqual(sumOf(days, NONE, "cash"), { amount: 0, orders: 0 });
  const parts = Array.from({ length: 24 }, (_, i) => ({
    id: String(i % 12),
    name: `S${i % 12}`,
    amounts: { net: i + 1, cash: i % 12 === 3 ? 1 : 0 },
    count: 1,
  }));
  const groups = groupsOf(parts, "net", 8);
  assert.equal(groups.length, 9);
  assert.equal(groups[0]!.name, "S11");
  assert.equal(groups[8]!.name, "4 others");
  assert.equal(
    groups.reduce((sum, { amount }) => sum + amount, 0),
    parts.reduce((sum, { amounts }) => sum + amounts.net, 0),
  );
  // What has nothing of it is left out
  assert.deepEqual(
    groupsOf(parts, "cash").map(({ name, amount }) => [name, amount]),
    [["S3", 2]],
  );
});
