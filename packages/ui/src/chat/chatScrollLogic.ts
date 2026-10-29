/**
 * Pure helper functions for chat scroll behavior and composer validation.
 * Designed for easy unit testing without native dependencies.
 */

export interface AutoScrollDecisionInput {
  /**
   * Distance from bottom in inverted list (0 = exactly at bottom, > 80 = scrolled up reading history)
   */
  scrollOffset: number;
  /**
   * Threshold in pixels under which user is considered "near bottom"
   */
  threshold?: number;
  /**
   * Whether the message was sent by the current user
   */
  isOwnMessage: boolean;
}

/**
 * Determines whether the chat list should automatically scroll to the bottom when a new message arrives.
 *
 * Rules:
 * 1. If the current user sent the message, ALWAYS auto-scroll to bottom.
 * 2. If incoming message is from a partner:
 *    - If user is already near bottom (offset <= threshold), auto-scroll.
 *    - If user is scrolled up reading old history (offset > threshold), DO NOT auto-scroll (show pill instead).
 */
export function shouldAutoScrollOnNewMessage({
  scrollOffset,
  threshold = 80,
  isOwnMessage,
}: AutoScrollDecisionInput): boolean {
  if (isOwnMessage) {
    return true;
  }
  return scrollOffset <= threshold;
}

/**
 * Validates whether message content is eligible for sending.
 * Disables send button when text is empty or contains only whitespace.
 */
export function canSendMessage(text: string): boolean {
  return typeof text === "string" && text.trim().length > 0;
}

/**
 * Filters quick message chips or formats quick action payloads.
 */
export const DRIVER_QUICK_MESSAGES = [
  "Tôi đang đến quán",
  "Quán đang chuẩn bị món",
  "Tôi đang trên đường giao đến bạn",
  "Tôi đã đến điểm giao, bạn ra nhận nhé",
  "Vui lòng chờ tôi 5 phút ạ",
] as const;

export const CUSTOMER_QUICK_MESSAGES = [
  "Quán cho mình xin thêm nước chấm nhé",
  "Mình gửi bạn bảo vệ toà nhà nhận giúp",
  "Đến nơi gọi mình xuống nhé",
  "Cảm ơn tài xế nhiều!",
] as const;
