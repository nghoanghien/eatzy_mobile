/**
 * Common data and status mappers across Eatzy applications
 */

export const ORDER_STATUS_MAP: Record<string, { label: string; color: string }> = {
  PENDING: { label: "Chờ xác nhận", color: "#F59E0B" },
  CONFIRMED: { label: "Đã xác nhận", color: "#3B82F6" },
  PREPARING: { label: "Đang chuẩn bị", color: "#8B5CF6" },
  READY_FOR_PICKUP: { label: "Sẵn sàng lấy món", color: "#10B981" },
  DELIVERING: { label: "Đang giao", color: "#06B6D4" },
  COMPLETED: { label: "Hoàn tất", color: "#22C55E" },
  CANCELLED: { label: "Đã hủy", color: "#EF4444" },
};

export function mapOrderStatus(status?: string | null) {
  if (!status) return { label: "Không xác định", color: "#9CA3AF" };
  return ORDER_STATUS_MAP[status.toUpperCase()] || { label: status, color: "#9CA3AF" };
}

export const PAYMENT_METHOD_MAP: Record<string, string> = {
  COD: "Tiền mặt khi nhận hàng",
  WALLET: "Ví Eatzy Pay",
  VNPAY: "VNPay QR",
  SEPAY: "Bank transfer",
  MOMO: "Ví MoMo",
  ZALOPAY: "ZaloPay",
};

export function mapPaymentMethod(method?: string | null): string {
  if (!method) return "Chưa chọn phương thức";
  return PAYMENT_METHOD_MAP[method.toUpperCase()] || method;
}
