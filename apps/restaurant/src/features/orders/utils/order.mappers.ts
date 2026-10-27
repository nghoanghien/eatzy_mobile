import type { RestaurantOrderDto } from "../../../services/restaurant-api/contracts";
import type { RestaurantOrder } from "../types/order.types";

export function mapApiStatusToRestaurantTab(
  status: string,
): RestaurantOrder["status"] {
  switch (status) {
    case "PENDING":
      return "pending";
    case "PREPARING":
    case "DRIVER_ASSIGNED":
      return "in_progress";
    case "READY":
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
      return "unsupported";
  }
}

export function mapOrderResponseToRestaurantOrder(
  response: RestaurantOrderDto,
): RestaurantOrder {
  return {
    id: String(response.id),
    code: String(response.id),
    rawOrderStatus: response.orderStatus,
    paymentMethod: response.paymentMethod,
    paymentStatus: response.paymentStatus,
    workflowStatus: response.workflowStatus,
    status: mapApiStatusToRestaurantTab(response.orderStatus),
    driverAcceptance: !response.driver
      ? "finding"
      : response.assignedAt
        ? "pending"
        : "accepted",
    driverOfferExpiresAt: response.driverOfferExpiresAt,
    customer: {
      id: String(response.customer.id),
      name: response.customer.name,
      phoneNumber: response.customer.phoneNumber,
    },
    deliveryLocation: {
      address: response.deliveryAddress,
      distance:
        response.distance === undefined ? undefined : `${response.distance} km`,
      lat: response.deliveryLatitude,
      lng: response.deliveryLongitude,
    },
    driver: response.driver
      ? {
          id: String(response.driver.id),
          name: response.driver.name,
          phoneNumber: response.driver.phoneNumber,
          vehiclePlate: response.driver.vehicleLicensePlate,
        }
      : undefined,
    items: response.orderItems.map((item) => ({
      id: String(item.id),
      name: item.dish.name,
      quantity: item.quantity,
      price: item.priceAtPurchase,
      options: item.orderItemOptions?.length
        ? {
            addons: item.orderItemOptions.map((option) => ({
              name: option.menuOption.name,
              price: option.menuOption.priceAdjustment,
            })),
          }
        : undefined,
    })),
    subtotal: response.subtotal,
    fee: response.deliveryFee,
    discount: response.discountAmount ?? 0,
    restaurantCommissionAmount: response.restaurantCommissionAmount ?? null,
    restaurantNetEarning: response.restaurantNetEarning ?? null,
    total: response.totalAmount,
    createdAt: response.createdAt,
    timeOnly: new Date(response.createdAt).toLocaleTimeString("vi-VN", {
      hour: "2-digit",
      minute: "2-digit",
    }),
    customerNotes: response.specialInstructions,
    cancellationReason: response.cancellationReason,
  };
}

export const driverLabels = {
  finding: "Đang tìm tài xế",
  pending: "Chờ tài xế xác nhận",
  accepted: "Tài xế đã nhận",
} as const;
