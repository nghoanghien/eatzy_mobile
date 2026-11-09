import type {
  LedgerEntry,
  LedgerParams,
  WalletDto,
} from "../services/restaurant-api/wallet";
import { ledgerDelta, ledgerParams } from "../services/restaurant-api/wallet";
import type {
  RestaurantOrderDto,
  Page,
} from "../services/restaurant-api/contracts";
import { RestaurantApiError } from "../services/restaurant-api/errors";
import type { ParsedQuery } from "query-string";

// Synthetic historical funding is seed data only, never an exposed deposit/withdraw action.
export function walletSeed(
  userId: number,
  owner: number,
  orders: RestaurantOrderDto[],
): { wallet: WalletDto; entries: LedgerEntry[] } {
  const wallet = { id: userId * 10, userId, balance: 0 },
    entries: LedgerEntry[] = [];
  const add = (
    transactionType: string,
    amount: number,
    description: string,
    status = "SUCCESS",
    order: { id: number } | null = null,
    date = "2026-12-01T00:00:00.000Z",
    id = userId * 10000 + entries.length + 1,
  ) => {
    const entry: LedgerEntry = {
      id,
      wallet: {
        id: wallet.id,
        user: {
          id: userId,
          name: entries.length % 2 ? null : `Chủ quán #${userId}`,
        },
      },
      order,
      amount,
      transactionType,
      description,
      status,
      balanceAfter: wallet.balance,
      createdAt: date,
      transactionDate: date,
    };
    if (status === "SUCCESS") wallet.balance += ledgerDelta(entry) ?? 0;
    entry.balanceAfter = wallet.balance;
    entries.push(entry);
  };
  if (owner === 1) {
    add("DEPOSIT", 100000, "Số dư đầu kỳ mẫu");
    add("PAYMENT", -5000, "O'Reilly 100%_ mẫu");
    add("REFUND", 0, "Điều chỉnh không phát sinh tiền");
    for (let i = 0; i < 21; i++) add("REFUND", 1000, `Hoàn tiền mẫu ${i + 1}`);
    add("WITHDRAWAL", 900000, "Yêu cầu mẫu thất bại", "FAILED");
    add("PAYMENT", 800000, "Giao dịch mẫu chờ xử lý", "PENDING");
  }
  const paid = orders
    .filter(
      (row) =>
        row.restaurant.id === owner &&
        row.orderStatus === "DELIVERED" &&
        row.paymentStatus === "PAID" &&
        row.restaurantNetEarning != null,
    )
    .sort(
      (a, b) =>
        Date.parse(a.deliveredAt ?? a.createdAt) -
          Date.parse(b.deliveredAt ?? b.createdAt) || a.id - b.id,
    );
  for (const order of paid)
    add(
      "RESTAURANT_EARNING",
      order.restaurantNetEarning!,
      `Thu nhập đơn #${order.id}`,
      "SUCCESS",
      { id: order.id },
      order.deliveredAt ?? order.createdAt,
      9000000 + order.id,
    );
  return { wallet, entries };
}

// Deliberately bounded mock DSL: equality on type/status, parentheses, AND/OR.
// Free-text search never enters this grammar, and rows are scoped by JWT before it runs.
function predicate(filter: string): (row: LedgerEntry) => boolean {
  if (filter.length > 2000)
    throw new RestaurantApiError("Filter quá dài.", 400);
  const tokens =
    filter.match(/transactionType|status|'[^']*'|\band\b|\bor\b|[():]|\S+/g) ??
    [];
  let index = 0;
  const fail = (): never => {
    throw new RestaurantApiError("Filter ví không hợp lệ.", 400);
  };
  const atom = (depth: number): ((row: LedgerEntry) => boolean) => {
    if (depth > 20) return fail();
    if (tokens[index] === "(") {
      index++;
      const test = expression(depth + 1);
      if (tokens[index++] !== ")") return fail();
      return test;
    }
    const field = tokens[index++],
      op = tokens[index++],
      value = tokens[index++];
    if (
      (field !== "transactionType" && field !== "status") ||
      op !== ":" ||
      !value ||
      !/^'[^']*'$/.test(value)
    )
      return fail();
    return (row) => row[field] === value.slice(1, -1);
  };
  const conjunction = (depth: number): ((row: LedgerEntry) => boolean) => {
    let left = atom(depth);
    while (tokens[index] === "and") {
      index++;
      const before = left,
        right = atom(depth);
      left = (row) => before(row) && right(row);
    }
    return left;
  };
  const expression = (depth: number): ((row: LedgerEntry) => boolean) => {
    let left = conjunction(depth);
    while (tokens[index] === "or") {
      index++;
      const before = left,
        right = conjunction(depth);
      left = (row) => before(row) || right(row);
    }
    return left;
  };
  const result = expression(0);
  if (index !== tokens.length) return fail();
  return result;
}
export function pageLedger(
  entries: LedgerEntry[],
  query: ParsedQuery,
): Page<LedgerEntry> {
  if (
    Object.entries(query).some(
      ([key, value]) =>
        !["page", "size", "sort", "filter", "search", "transactionId"].includes(
          key,
        ) || typeof value !== "string",
    )
  )
    throw new RestaurantApiError("Query ví không hợp lệ.", 400);
  const params: LedgerParams = {};
  for (const name of ["page", "size", "transactionId"] as const)
    if (query[name] !== undefined) {
      const text = String(query[name]);
      if (!/^[1-9]\d*$/.test(text))
        throw new RestaurantApiError("Phân trang/ID không hợp lệ.", 400);
      params[name] = Number(text);
    }
  for (const name of ["sort", "filter", "search"] as const)
    if (typeof query[name] === "string") params[name] = query[name];
  const {
    page = 1,
    size = 20,
    sort = "createdAt,desc",
    search,
    transactionId,
    filter,
  } = ledgerParams(params);
  let rows = entries.filter(
    filter === undefined ? () => true : predicate(filter),
  );
  if (search || transactionId)
    rows = rows.filter(
      (row) =>
        row.id === transactionId ||
        (Boolean(search) &&
          `${row.transactionType} ${row.description}`
            .toLocaleLowerCase()
            .includes(search!.toLocaleLowerCase())),
    );
  const [field, direction] = sort.split(",");
  const get = (row: LedgerEntry) =>
    field === "createdAt" || field === "transactionDate"
      ? Date.parse(row[field])
      : field === "orderId"
        ? (row.order?.id ?? -1)
        : row[
            field as
              | "id"
              | "createdAt"
              | "transactionDate"
              | "amount"
              | "balanceAfter"
              | "transactionType"
              | "status"
          ];
  rows.sort((a, b) => {
    const aa = get(a),
      bb = get(b);
    const compared =
      typeof aa === "number" && typeof bb === "number"
        ? aa - bb
        : String(aa).localeCompare(String(bb));
    return (direction === "asc" ? compared : -compared) || b.id - a.id;
  });
  return {
    result: rows.slice((page - 1) * size, page * size),
    meta: {
      page,
      pageSize: size,
      total: rows.length,
      pages: Math.ceil(rows.length / size),
    },
  };
}
