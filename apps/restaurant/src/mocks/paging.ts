import type {
  Page,
  RestaurantOrderDto,
} from "../services/restaurant-api/contracts";
import { RestaurantApiError } from "../services/restaurant-api/errors";
import type { ParsedQuery } from "query-string";

export function pageOrders(
  orders: RestaurantOrderDto[],
  query: ParsedQuery,
): Page<RestaurantOrderDto> {
  const allowed = new Set(["page", "size", "sort", "filter"]);
  for (const [key, value] of Object.entries(query)) {
    if (!allowed.has(key) || typeof value !== "string")
      throw new RestaurantApiError("Tham số truy vấn chưa được hỗ trợ.", 400);
  }
  const get = (key: string) => {
    const value = query[key];
    return typeof value === "string" ? value : null;
  };
  const integer = (key: string, fallback: number, max: number) => {
    const raw = get(key);
    if (raw !== null && !/^[1-9]\d*$/.test(raw))
      throw new RestaurantApiError("Phân trang không hợp lệ.", 400);
    const value = raw === null ? fallback : Number(raw);
    if (!Number.isSafeInteger(value) || value > max)
      throw new RestaurantApiError("Phân trang vượt giới hạn.", 400);
    return value;
  };
  const page = integer("page", 1, Number.MAX_SAFE_INTEGER);
  const size = integer("size", 20, 100);
  const filter = get("filter");
  let result = [...orders];
  if (filter !== null) {
    const clauses = filter.split(/\s+or\s+/);
    const states = clauses.map((clause) => {
      const match = /^orderStatus\s*:\s*'([A-Z_]+)'$/.exec(clause.trim());
      if (!match)
        throw new RestaurantApiError(
          "Bộ lọc trạng thái chưa được hỗ trợ.",
          400,
        );
      return match[1]!;
    });
    result = result.filter((order) => states.includes(order.orderStatus));
  }
  const sort = get("sort") ?? "createdAt,desc";
  if (!["createdAt,desc", "createdAt,asc", "id,desc", "id,asc"].includes(sort))
    throw new RestaurantApiError("Thứ tự sắp xếp chưa được hỗ trợ.", 400);
  const [field, direction] = sort.split(",");
  result.sort((a, b) => {
    const diff =
      field === "id"
        ? a.id - b.id
        : Date.parse(a.createdAt) - Date.parse(b.createdAt) || a.id - b.id;
    return direction === "asc" ? diff : -diff;
  });
  return {
    result: result.slice((page - 1) * size, page * size),
    meta: {
      page,
      pageSize: size,
      total: result.length,
      pages: Math.ceil(result.length / size),
    },
  };
}
