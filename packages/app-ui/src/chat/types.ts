export interface ChatMessage {
  id: string;
  senderId: string;
  text: string;
  timestamp: string;
  isMe: boolean;
}

/** One conversation in the list. */
export interface ChatSession {
  id: string;
  type: "partner" | "system";
  partnerName: string;
  partnerAvatar?: string;
  lastMessage: string;
  lastMessageTime: string;
  unreadCount: number;
  isVerified?: boolean;
}

export const chatIdOf = (orderId: number) => `order_${orderId}`;
export const orderIdOf = (chatId: string) => Number(chatId.replace("order_", "")) || null;
