import { BadgeCheck, Bike, ChefHat, ClipboardList, Clock, QrCode, X, type LucideIcon } from "@repo/ui";

export interface OrderStatusStyle {
  label: string;
  icon: LucideIcon;
  /** Tailwind text colour class. */
  color: string;
  /** Tailwind background class for the card "shell". */
  bg: string;
  iconBg: string;
  /** Border of the chip on the photo. */
  border: string;
  /** Raw hex used for icon strokes. */
  iconColor: string;
}

const AMBER = { color: "text-amber-700", bg: "bg-amber-200/30", iconBg: "bg-amber-200/40", border: "border-amber-100/50", iconColor: "#B45309" };
const LIME = { color: "text-lime-700", bg: "bg-lime-200/30", iconBg: "bg-lime-200/40", border: "border-lime-100/50", iconColor: "#4D7C0F" };
const RED = { color: "text-red-700", bg: "bg-red-50/95", iconBg: "bg-red-200/40", border: "border-red-100/50", iconColor: "#B91C1C" };
const GRAY = { color: "text-gray-700", bg: "bg-gray-200/30", iconBg: "bg-gray-200/40", border: "border-gray-100/50", iconColor: "#374151" };

/** Visual config per backend order status (mirrors web `statusConfig`). */
export const ORDER_STATUS_STYLES: Record<string, OrderStatusStyle> = {
  /** Not of the backend: see `stageOf`. */
  UNPAID: { label: "Unpaid", icon: QrCode, ...AMBER },
  PENDING: { label: "Pending", icon: Clock, ...GRAY },
  PLACED: { label: "Placed", icon: ClipboardList, ...AMBER },
  PREPARING: { label: "Preparing", icon: ChefHat, ...AMBER },
  READY: { label: "Ready", icon: ChefHat, ...AMBER },
  DRIVER_ASSIGNED: { label: "Driver", icon: Bike, ...AMBER },
  PICKED_UP: { label: "Picked Up", icon: Bike, ...AMBER },
  ARRIVED: { label: "Arrived", icon: Bike, ...LIME },
  DELIVERED: { label: "Completed", icon: BadgeCheck, ...LIME },
  CANCELLED: { label: "Cancelled", icon: X, ...RED },
  REJECTED: { label: "Rejected", icon: X, ...RED },
};

export function getOrderStatusStyle(status: string): OrderStatusStyle {
  return ORDER_STATUS_STYLES[status] ?? ORDER_STATUS_STYLES.PENDING;
}

/** Long sentence shown next to the status chip. */
export function getStatusDescription(status: string): string {
  switch (status) {
    case "UNPAID": return "Waiting for payment";
    case "PENDING": return "Waiting for confirmation";
    case "PLACED": return "Order placed";
    case "PREPARING": return "The store is preparing it";
    case "READY": return "Waiting for the driver to pick it up";
    case "DRIVER_ASSIGNED": return "Driver on the way to the store";
    case "PICKED_UP": return "On the way to you";
    case "ARRIVED": return "Your driver has arrived";
    case "DELIVERED": return "Order delivered";
    case "CANCELLED": return "Order cancelled";
    case "REJECTED": return "Order declined";
    default: return "Updating...";
  }
}

/** Short Vietnamese label for headers. */
export function statusLabel(status: string): string {
  switch (status) {
    case "UNPAID": return "Unpaid";
    case "PENDING": return "Pending";
    case "PLACED": return "Placed";
    case "PREPARING": return "Preparing";
    case "DRIVER_ASSIGNED":
    case "READY": return "Driver found";
    case "PICKED_UP": return "Delivering";
    case "ARRIVED": return "Arrived";
    case "DELIVERED": return "Delivered";
    case "CANCELLED": return "Cancelled";
    default: return status;
  }
}

export const CANCELLATION_REASONS = [
  "I changed my mind",
  "Wrong items or quantity",
  "The delivery takes too long",
  "The price is higher than expected",
  "Another reason",
];

export const ACTIVE_ORDER_STATUSES = ["PENDING", "PLACED", "PREPARING", "DRIVER_ASSIGNED", "READY", "PICKED_UP", "ARRIVED"];
