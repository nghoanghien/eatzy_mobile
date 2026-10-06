import React, { useCallback, useMemo } from "react";
import { useRouter, useLocalSearchParams } from "expo-router";
import { OrderChatView, ChatMessageItemData, DRIVER_QUICK_MESSAGES } from "@repo/ui";
import { useOrderChat, ChatMessageNotification } from "@repo/socket";
import { useMessageSound } from "@repo/hooks";
import { MOCK_CHAT_SESSIONS } from "@repo/mock";
import { useAuthStore } from "@repo/store";

export const DriverChatScreen: React.FC = () => {
  const router = useRouter();
  const params = useLocalSearchParams<{ orderId?: string; customerName?: string; customerPhone?: string }>();
  const orderId = Number(params.orderId) || 1003;
  const customerName = params.customerName || "Nguyễn Văn Nam";
  const customerPhone = params.customerPhone || "0912345678";

  const { user } = useAuthStore();
  const currentUserId = user?.id || 3;

  // Find matching session in mock data
  const session = useMemo(() => {
    return MOCK_CHAT_SESSIONS.find((s) => s.orderId === orderId) || MOCK_CHAT_SESSIONS[0];
  }, [orderId]);

  const initialMessages: ChatMessageItemData[] = useMemo(() => {
    return session.messages.map((m, idx) => ({
      id: `driver-init-${m.orderId}-${idx}`,
      orderId: m.orderId,
      senderId: m.senderId,
      senderName: m.senderName,
      senderType: m.senderType,
      message: m.message,
      timestamp: m.timestamp,
      status: "sent",
    }));
  }, [session]);

  const { playMessageSound } = useMessageSound({
    currentUserId: String(currentUserId),
  });

  // Socket chat handler
  const handleMessageReceived = useCallback(
    (msg: ChatMessageNotification) => {
      playMessageSound();
    },
    [playMessageSound]
  );

  const { sendMessage } = useOrderChat(orderId, handleMessageReceived);

  const handleSendMessage = useCallback(
    async (text: string) => {
      const sent = sendMessage(text);
      return sent;
    },
    [sendMessage]
  );

  return (
    <OrderChatView
      orderId={orderId}
      partnerName={customerName}
      partnerRole="CUSTOMER"
      partnerPhone={customerPhone}
      currentUserId={currentUserId}
      currentUserType="DRIVER"
      initialMessages={initialMessages}
      quickMessages={DRIVER_QUICK_MESSAGES}
      onSendMessage={handleSendMessage}
      onBack={() => router.back()}
    />
  );
};

export default DriverChatScreen;
