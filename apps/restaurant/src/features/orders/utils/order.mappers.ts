import type { RestaurantOrderDto } from "../../../services/restaurant-api/contracts";
import type { RestaurantOrder, RestaurantTab } from "../types/order.types";

/**
 * Maps backend / API order status to Restaurant operational tab or final state
 */
export function mapApiStatusToRestaurantTab(
  apiStatus: string,
): RestaurantTab | "picked" | "completed" | "cancelled" {
  switch (apiStatus) {
    case "PENDING":
    case "PLACED":
      return "pending";
    case "PREPARING":
    case "DRIVER_ASSIGNED":
    case "PREPARED":
      return "in_progress";
    case "READY":
    case "PICKED":
      return "waiting_driver";
    case "PICKED_UP":
    case "ARRIVED":
      return "picked";
    case "DELIVERED":
      return "completed";
    case "CANCELLED":
    case "REJECTED":
      return "cancelled";
    default:
      return "pending";
  }
}

/**
 * Maps OrderResponse (from REST API / centralized mockDb) to RestaurantOrder for UI components
 */
export function mapOrderResponseToRestaurantOrder(
  response: RestaurantOrderDto,
): RestaurantOrder {
  const createdAtDate = response.createdAt
    ? new Date(response.createdAt)
    : new Date();
  const timeOnly = !isNaN(createdAtDate.getTime())
    ? createdAtDate.toLocaleTimeString("vi-VN", {
        hour: "2-digit",
        minute: "2-digit",
      })
    : "Vừa xong";

  const status = mapApiStatusToRestaurantTab(response.orderStatus);

  const driver = response.driver
    ? {
        id: response.driver.id ? String(response.driver.id) : undefined,
        name: response.driver.name || "Tài xế Eatzy",
        phoneNumber: response.driver.phoneNumber || "0933881122",
        vehiclePlate: response.driver.vehicleLicensePlate || "59-P1 888.88",
        statusText:
          status === "waiting_driver"
            ? "Đang đến quán nhận món"
            : status === "in_progress"
              ? "Tài xế đã nhận đơn"
              : undefined,
      }
    : status === "waiting_driver" || status === "in_progress"
      ? {
          id: "DRV-504",
          name: "Phan Quốc Bảo",
          phoneNumber: "0933881122",
          vehiclePlate: "59-P1 556.78",
          statusText: "Đang nhận đơn và di chuyển",
        }
      : undefined;

  return {
    id: String(response.id),
    code: String(response.id).slice(-4),
    status,
    customer: {
      id: response.customer?.id ? String(response.customer.id) : "CUST-1",
      name: response.customer?.name || "Khách hàng Eatzy",
      phoneNumber: response.customer?.phoneNumber || "0901234567",
    },
    deliveryLocation: {
      address:
        response.deliveryAddress || "85 Nguyễn Huệ, Bến Nghé, Quận 1, TP.HCM",
      distance: response.distance ? `${response.distance} km` : "2.4 km",
      lat: response.deliveryLatitude,
      lng: response.deliveryLongitude,
    },
    driver,
    items: (response.orderItems || []).map((item, idx) => ({
      id: String(item.id || idx + 1),
      name: item.dish?.name || "Món ăn",
      quantity: item.quantity || 1,
      price: item.priceAtPurchase ?? item.dish?.price ?? 0,
      options:
        item.orderItemOptions && item.orderItemOptions.length > 0
          ? {
              addons: item.orderItemOptions.map((opt) => ({
                name: opt.menuOption.name,
                price: opt.menuOption.priceAdjustment,
              })),
            }
          : undefined,
    })),
    subtotal: response.subtotal ?? 0,
    fee: response.deliveryFee ?? 0,
    discount: response.discountAmount ?? 0,
    commissionRate: 15,
    total: response.totalAmount ?? 0,
    createdAt: response.createdAt || new Date().toISOString(),
    timeOnly,
    customerNotes: response.specialInstructions || undefined,
  };
}
