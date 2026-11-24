import type { RestaurantOrderDto } from "@repo/types/restaurant-contract/contracts";
import { RestaurantApiError } from "@repo/types/restaurant-contract/errors";

export function applyKitchenAction(
  order: RestaurantOrderDto,
  action: string,
  reason?: string,
): void {
  if (order.workflowStatus && order.workflowStatus !== "ACTIVE")
    throw new RestaurantApiError(
      "Quy trình đơn đang chờ xử lý hoặc cần kiểm tra.",
      409,
    );
  if (action === "reject" && !reason?.trim())
    throw new RestaurantApiError("Vui lòng nhập lý do từ chối.", 400);
  const allowed =
    action === "ready" ? ["PREPARING", "DRIVER_ASSIGNED"] : ["PENDING"];
  if (!allowed.includes(order.orderStatus))
    throw new RestaurantApiError(
      "Đơn hàng đã thay đổi. Vui lòng kiểm tra lại.",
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
