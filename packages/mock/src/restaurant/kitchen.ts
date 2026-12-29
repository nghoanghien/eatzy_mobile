import type { RestaurantOrderDto } from "@repo/types/restaurant-contract/contracts";
import { RestaurantApiError } from "@repo/types/restaurant-contract/errors";

export function applyKitchenAction(
  order: RestaurantOrderDto,
  action: string,
  reason?: string,
): void {
  if (order.workflowStatus && order.workflowStatus !== "ACTIVE")
    throw new RestaurantApiError(
      "This order is being processed. Please check it again.",
      409,
    );
  if (action === "reject" && !reason?.trim())
    throw new RestaurantApiError("Please say why you decline this order.", 400);
  const allowed =
    action === "ready" ? ["PREPARING", "DRIVER_ASSIGNED"] : ["PENDING"];
  if (!allowed.includes(order.orderStatus))
    throw new RestaurantApiError(
      "This order has changed. Please check it again.",
      409,
    );
  order.orderStatus =
    action === "accept"
      ? "PREPARING"
      : action === "ready"
        ? "READY"
        : "REJECTED";
  if (action === "reject") {
    order.cancellationReason = reason!.trim();
    delete order.driver;
    delete order.assignedAt;
    order.driverOfferExpiresAt = null;
  }
}
