import type { RestaurantOrderDto } from "@repo/types/restaurant-contract/contracts";
import { RestaurantApiError } from "@repo/types/restaurant-contract/errors";
export function filterHistory(
  orders: RestaurantOrderDto[],
  filter: string,
): RestaurantOrderDto[] {
  const invalid = (): never => {
    throw new RestaurantApiError("Bộ lọc đơn hàng chưa được hỗ trợ.", 400);
  };
  if (!filter.trim() || filter.length > 2048) return invalid();
  const conditions = filter.split(/\s+and\s+/).map((part) => {
    let text = part.trim();
    if (text.startsWith("(") && text.endsWith(")")) text = text.slice(1, -1);
    const date = /^createdAt([<>]):'([^']+)'$/.exec(text);
    if (date) {
      if (
        !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(date[2]!) ||
        !Number.isFinite(Date.parse(date[2]!))
      )
        return invalid();
      const time = Date.parse(date[2]!);
      return (order: RestaurantOrderDto) =>
        date[1] === ">"
          ? Date.parse(order.createdAt) >= time
          : Date.parse(order.createdAt) <= time;
    }
    const search = /^id ~ '([^']*)' or customerNameSnapshot ~~ '([^']*)'$/.exec(text);
    if (search) {
      const plain = (value: string) => value.replace(/^\*|\*$/g, "").toLowerCase();
      return (order: RestaurantOrderDto) =>
        String(order.id) === plain(search[1]!) || order.customer.name.toLowerCase().includes(plain(search[2]!));
    }
    const clauses = text.split(/\s+or\s+/).map((clause) => {
      const match =
        /^(orderStatus|paymentMethod|paymentStatus)\s*[:~]\s*'([A-Za-z_]+)'$/.exec(
          clause.trim(),
        );
      if (!match) return invalid();
      return {
        field: match[1] as "orderStatus" | "paymentMethod" | "paymentStatus",
        value: match[2]!,
      };
    });
    if (clauses.some((clause) => clause.field !== clauses[0]?.field))
      return invalid();
    return (order: RestaurantOrderDto) =>
      clauses.some((clause) => order[clause.field] === clause.value);
  });
  return orders.filter((order) =>
    conditions.every((condition) => condition(order)),
  );
}
