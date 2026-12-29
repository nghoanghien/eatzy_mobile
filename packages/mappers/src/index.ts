/**
 * Common data and status mappers across Eatzy applications
 */

export const ORDER_STATUS_MAP: Record<string, { label: string; color: string }> = {
  PENDING: { label: "Pending", color: "#F59E0B" },
  CONFIRMED: { label: "Confirmed", color: "#3B82F6" },
  PREPARING: { label: "Preparing", color: "#8B5CF6" },
  READY_FOR_PICKUP: { label: "Ready", color: "#10B981" },
  DELIVERING: { label: "Delivering", color: "#06B6D4" },
  COMPLETED: { label: "Completed", color: "#22C55E" },
  CANCELLED: { label: "Cancelled", color: "#EF4444" },
};

export function mapOrderStatus(status?: string | null) {
  if (!status) return { label: "Unknown", color: "#9CA3AF" };
  return ORDER_STATUS_MAP[status.toUpperCase()] || { label: status, color: "#9CA3AF" };
}

export const PAYMENT_METHOD_MAP: Record<string, string> = {
  COD: "Cash on delivery",
  WALLET: "Eatzy Wallet",
  VNPAY: "VNPay QR",
  SEPAY: "Bank transfer",
  MOMO: "MoMo",
  ZALOPAY: "ZaloPay",
};

export function mapPaymentMethod(method?: string | null): string {
  if (!method) return "No method chosen";
  return PAYMENT_METHOD_MAP[method.toUpperCase()] || method;
}
