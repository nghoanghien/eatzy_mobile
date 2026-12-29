import type { InboxItem } from "@repo/types/restaurant-contract/notifications";

/** What the server writes is partly meant for its own log ("Order operation completed"). */
const WORDS: Record<string, [title: string, message: string]> = {
  PENDING: ["Đã đặt đơn", "Đơn của bạn đang chờ quán xác nhận."],
  PLACED: ["Đã đặt đơn", "Đơn của bạn đang chờ quán xác nhận."],
  PREPARING: ["Quán đã nhận đơn", "Quán đang chuẩn bị món cho bạn."],
  DRIVER_ASSIGNED: ["Đã có tài xế", "Tài xế đang tới quán lấy món."],
  READY: ["Món đã làm xong", "Món đang chờ tài xế tới lấy."],
  PICKED_UP: ["Món đang trên đường", "Tài xế đã lấy món và đang giao đến bạn."],
  ARRIVED: ["Tài xế đã tới nơi", "Tài xế đang đợi bạn ra nhận món."],
  DELIVERED: ["Giao hàng thành công", "Chúc bạn ngon miệng!"],
  CANCELLED: ["Đơn đã bị huỷ", "Đơn của bạn không thực hiện được."],
  REJECTED: ["Đơn đã bị huỷ", "Quán không nhận được đơn này."],
};

/**
 * The inbox as the customer reads it, newest first: each step of an order once. The server also tells what goes on
 * within a step, such as the search for a driver.
 */
export function noticesOf(items: InboxItem[]): InboxItem[] {
  const steps = new Map<number, InboxItem>();
  const notices: InboxItem[] = [];
  for (const item of [...items].reverse()) {
    const { orderId, orderStatus } = item.notification;
    const words = orderStatus ? WORDS[orderStatus] : undefined;
    if (!orderId || !words) {
      notices.push(item);
      continue;
    }
    const last = steps.get(orderId);
    if (last && last.notification.orderStatus === orderStatus) {
      if (item.readAt === null) last.readAt = null;
      continue;
    }
    const notice = { ...item, notification: { ...item.notification, title: words[0], message: words[1] } };
    steps.set(orderId, notice);
    notices.push(notice);
  }
  return notices.reverse();
}
