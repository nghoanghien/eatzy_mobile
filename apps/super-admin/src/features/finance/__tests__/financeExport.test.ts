import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { WalletTransactionResponse, WalletTransactionsBackendRes } from "@repo/types";
import { ALL_COLUMNS, FINANCE_EXPORT_LIMIT, financeCsv, financeFileName, loadFinanceExport } from "../financeExport";

const row = (id: number, change: Partial<WalletTransactionResponse> = {}) =>
  ({
    id,
    amount: 1000,
    balanceAfter: 5000,
    transactionType: "PAYMENT",
    status: "SUCCESS",
    description: "Payment",
    createdAt: "2026-12-26T00:00:00Z",
    wallet: { user: { id: 7, name: "Hà" } },
    ...change,
  }) as unknown as WalletTransactionResponse;

const page = (rows: WalletTransactionResponse[], total: number, at: number) =>
  ({
    data: { result: rows, meta: { page: at, pageSize: 100, pages: Math.ceil(total / 100), total } },
  }) as unknown as WalletTransactionsBackendRes;

const range = (from: number, count: number) => Array.from({ length: count }, (_, i) => row(from + i));

describe("loadFinanceExport", () => {
  it("loads each page with the filters in use", async () => {
    const asked: unknown[] = [];
    const rows = await loadFinanceExport(
      async (params) => {
        asked.push(params);
        return params.page === 1 ? page(range(1, 100), 130, 1) : page(range(101, 30), 130, 2);
      },
      { search: "ví", sort: "id,desc" },
    );
    assert.equal(rows.length, 130);
    assert.deepEqual(asked, [
      { search: "ví", sort: "id,desc", page: 1, size: 100 },
      { search: "ví", sort: "id,desc", page: 2, size: 100 },
    ]);
  });

  it("is empty when there is nothing", async () => {
    assert.deepEqual(await loadFinanceExport(async () => page([], 0, 1), {}), []);
  });

  it("refuses more rows than the limit", async () => {
    const total = FINANCE_EXPORT_LIMIT + 1;
    await assert.rejects(
      loadFinanceExport(async () => page(range(1, 100), total, 1), {}),
      /At most 500/,
    );
  });

  it("gives up when the ledger changes in between", async () => {
    const load = (second: WalletTransactionsBackendRes) =>
      loadFinanceExport(async (params) => (params.page === 1 ? page(range(1, 100), 130, 1) : second), {});
    await assert.rejects(load(page(range(101, 31), 131, 2)), /just changed/);
    await assert.rejects(load(page(range(100, 30), 130, 2)), /just changed/);
    await assert.rejects(load(page([], 130, 2)), /incomplete/);
  });
});

describe("financeCsv", () => {
  it("starts with a mark for Excel and quotes every text", () => {
    const csv = financeCsv([row(1, { description: 'Nói "cảm ơn", hẹn gặp' })], ["id", "userName", "description"]);
    assert.equal(csv, '\uFEFF"Transaction ID","Wallet Owner","Description"\r\n"1","Hà","Nói ""cảm ơn"", hẹn gặp"\r\n');
  });

  it("never lets a text run as a formula, and leaves numbers alone", () => {
    for (const text of ["=1+1", " +1", "@SUM(A1)", "-2", "\tx"]) {
      assert.ok(financeCsv([row(1, { description: text })], ["description"]).includes(`"'${text}"`), text);
    }
    assert.ok(financeCsv([row(1, { amount: -1000 })], ["amount"]).includes('"-1000"'));
  });

  it("needs columns that exist, each one once", () => {
    assert.throws(() => financeCsv([], []));
    assert.throws(() => financeCsv([], ["id", "id"]));
    assert.throws(() => financeCsv([], ["wallet"] as never));
    assert.equal(financeCsv([], ALL_COLUMNS).split("\r\n").length, 2);
  });

  it("has a file name every phone accepts", () => {
    assert.equal(financeFileName(new Date("2026-12-26T08:09:10Z")), "eatzy-transactions-2026-12-26-08-09-10.csv");
  });
});
