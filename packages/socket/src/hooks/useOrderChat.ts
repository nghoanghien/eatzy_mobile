import { useCallback, useEffect } from "react";
import { useSocket } from "../SocketProvider";

export interface ChatMessageNotification {
  type: string;
  recipientEmail: string;
  message: string;
  timestamp: string;
  orderId: number;
  senderId: number;
  senderName: string;
  senderType: "DRIVER" | "CUSTOMER";
}

/** The messages of one order as they come in, and the way to send one. */
export function useOrderChat(orderId: number | null, onMessageReceived: (msg: ChatMessageNotification) => void) {
  const { connected, subscribe, publish } = useSocket();

  useEffect(() => {
    if (!connected || !orderId) return;
    return subscribe<ChatMessageNotification>(`/user/queue/chat/order/${orderId}`, onMessageReceived);
  }, [connected, orderId, subscribe, onMessageReceived]);

  const sendMessage = useCallback(
    (text: string) => connected && !!orderId && publish(`/app/chat/${orderId}`, { message: text, messageType: "TEXT" }),
    [connected, orderId, publish],
  );
  return { connected, sendMessage };
}
