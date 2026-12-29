import type {
  LedgerEntry,
  LedgerParams,
  WalletDto,
} from "@repo/types/restaurant-contract/wallet";
import {
  ledgerDelta,
  ledgerParams,
} from "@repo/types/restaurant-contract/wallet";
import type {
  RestaurantOrderDto,
  Page,
} from "@repo/types/restaurant-contract/contracts";
import { RestaurantApiError } from "@repo/types/restaurant-contract/errors";
import type { ParsedQuery } from "./query";

// Synthetic historical funding is seed data only, never an exposed deposit/withdraw action.
export function walletSeed(
  userId: number,
  owner: number,
  orders: RestaurantOrderDto[],
): { wallet: WalletDto; entries: LedgerEntry[] } {
  const wallet = {
      id: userId * 10,
      user: {
        id: userId,
        email: `restaurant.${owner === 1 ? "a" : "b"}@example.test`,
        name: `Chủ quán #${userId}`,
      },
      balance: 0,
    },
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
          name: `Chủ quán #${userId}`,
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
    add("DEPOSIT", 100000, "Opening balance (sample)");
    add("PAYMENT", -5000, "O'Reilly 100%_ sample");
    add("REFUND", 0, "Correction without money");
    for (let i = 0; i < 21; i++) add("REFUND", 1000, `Sample refund ${i + 1}`);
    add("WITHDRAWAL", -900000, "Failed sample withdrawal", "FAILED");
    add("PAYMENT", -800000, "Pending sample payment", "PENDING");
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
      `Income from order #${order.id}`,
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
    throw new RestaurantApiError("The filter is too long.", 400);
  const tokens =
    filter.match(
      /transactionType|description|status|createdAt|amount|id|'[^']*'|\band\b|\bor\b|[<>][:=]|-?\d+|[():~]|\S+/g,
    ) ?? [];
  let index = 0;
  const fail = (): never => {
    throw new RestaurantApiError("The wallet filter is not valid.", 400);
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
    if ((field === "createdAt" || field === "amount") && /^[<>][:=]$/.test(op ?? "") && value) {
      const edge = field === "amount" ? Number(value) : Date.parse(value.slice(1, -1));
      if (!Number.isFinite(edge)) return fail();
      return (row) => {
        const actual = field === "amount" ? row.amount : Date.parse(row.createdAt);
        return op!.startsWith(">") ? actual >= edge : actual <= edge;
      };
    }
    if (
      !["transactionType", "status", "id", "description"].includes(
        field ?? "",
      ) ||
      ![":", "~"].includes(op ?? "") ||
      !value ||
      !/^'[^']*'$/.test(value)
    )
      return fail();
    const wanted = value.slice(1, -1);
    return (row) => {
      const actual = String(
        row[field as "transactionType" | "status" | "id" | "description"],
      );
      if (op === ":") return actual === wanted;
      const escaped = wanted
        .split("*")
        .map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
        .join(".*");
      return new RegExp(`^${escaped}$`, "i").test(actual);
    };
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
        ) ||
        typeof value !== "string",
    )
  )
    throw new RestaurantApiError("The wallet parameters are not valid.", 400);
  const params: LedgerParams = {};
  for (const name of ["page", "size", "transactionId"] as const)
    if (query[name] !== undefined) {
      const text = String(query[name]);
      if (!/^[1-9]\d*$/.test(text))
        throw new RestaurantApiError("The page or the id is not valid.", 400);
      params[name] = Number(text);
    }
  for (const name of ["sort", "filter", "search"] as const)
    if (typeof query[name] === "string") params[name] = query[name];
  const {
    page = 1,
    size = 20,
    sort = "createdAt,desc",
    filter,
    search,
    transactionId,
  } = ledgerParams(params);
  const isAllowed = filter === undefined ? () => true : predicate(filter);
  const isWanted = (row: LedgerEntry) =>
    (search === undefined && transactionId === undefined) ||
    row.id === transactionId ||
    (search !== undefined &&
      `${row.description} ${row.transactionType}`
        .toLowerCase()
        .includes(search.toLowerCase()));
  const rows = entries.filter((row) => isAllowed(row) && isWanted(row));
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
