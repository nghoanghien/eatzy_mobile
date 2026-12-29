import type { RestaurantOrderDto } from "../restaurant-api/contracts";

export function arrivalBaseline(orders: RestaurantOrderDto[]) {
  return {
    ids: new Set(orders.map((order) => order.id)),
    latest: Math.max(0, ...orders.map((order) => Date.parse(order.createdAt))),
    maxId: Math.max(0, ...orders.map((order) => order.id)),
  };
}
// Feed only fresh first-page arrivals into the shared pending-order detector.
// Old pagination rows and existing orders changing status are not arrivals.
export function pendingArrivals(
  orders: RestaurantOrderDto[],
  baseline: ReturnType<typeof arrivalBaseline>,
  active: boolean,
) {
  if (!active) return [];
  return orders
    .filter(
      (order) =>
        order.orderStatus === "PENDING" &&
        !baseline.ids.has(order.id) &&
        (Date.parse(order.createdAt) > baseline.latest ||
          (Date.parse(order.createdAt) === baseline.latest &&
            order.id > baseline.maxId)),
    )
    .map((order) => ({ id: order.id, status: "pending" }));
}

/** The orders that are past the counter already. */
export const cookingBaseline = (orders: RestaurantOrderDto[]) =>
  new Set(orders.filter((order) => order.orderStatus !== "PENDING").map((order) => order.id));
/** Those that the kitchen has not been told about yet. */
export const cookingArrivals = (orders: RestaurantOrderDto[], seen: ReadonlySet<number>) =>
  orders.filter((order) => order.orderStatus === "PREPARING" && !seen.has(order.id)).map((order) => order.id);
