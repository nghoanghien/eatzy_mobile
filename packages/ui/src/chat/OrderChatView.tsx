import React, { useState, useCallback, useRef, useEffect, useMemo } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Linking,
  Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { List } from "../lists/List";
import { StickyComposer } from "../keyboard/StickyComposer";
import { ChatMessageBubble, ChatMessageItemData } from "./ChatMessageBubble";
import { chatDraftManager } from "./ChatDraftManager";
import {
  shouldAutoScrollOnNewMessage,
  canSendMessage,
  DRIVER_QUICK_MESSAGES,
  CUSTOMER_QUICK_MESSAGES,
} from "./chatScrollLogic";
import { haptic } from "../utils/haptics";
import { ArrowLeft, Phone, Send } from "lucide-react-native";
import { cn } from "../tailwind";

export interface OrderChatViewProps {
  orderId: number;
  partnerName: string;
  partnerRole?: "DRIVER" | "CUSTOMER" | "RESTAURANT";
  partnerAvatar?: string;
  partnerPhone?: string;
  currentUserId?: number | string;
  currentUserType: "DRIVER" | "CUSTOMER";
  initialMessages?: ChatMessageItemData[];
  quickMessages?: readonly string[];
  onSendMessage?: (text: string) => boolean | Promise<boolean>;
  onBack?: () => void;
  onCall?: (phone: string) => void;
}

export const OrderChatView: React.FC<OrderChatViewProps> = ({
  orderId,
  partnerName,
  partnerRole = "DRIVER",
  partnerAvatar,
  partnerPhone = "0901234567",
  currentUserId = 1,
  currentUserType,
  initialMessages = [],
  quickMessages = currentUserType === "DRIVER" ? DRIVER_QUICK_MESSAGES : CUSTOMER_QUICK_MESSAGES,
  onSendMessage,
  onBack,
  onCall,
}) => {
  // Messages ordered newest-first for inverted list (index 0 = newest at bottom)
  const [messages, setMessages] = useState<ChatMessageItemData[]>(() => {
    return [...initialMessages].reverse();
  });

  // Draft restored from session draft manager
  const [draft, setDraft] = useState<string>(() => chatDraftManager.getDraft(orderId));
  const [hasNewMessageBelow, setHasNewMessageBelow] = useState(false);

  // Track scroll position to determine whether user is near bottom
  const scrollOffsetRef = useRef(0);
  const flashListRef = useRef<any>(null);

  // Sync draft changes with draft manager
  const handleDraftChange = useCallback(
    (text: string) => {
      setDraft(text);
      chatDraftManager.setDraft(orderId, text);
    },
    [orderId]
  );

  // Handle incoming message from socket or props
  const pushIncomingMessage = useCallback(
    (incoming: Omit<ChatMessageItemData, "id"> & { id?: string }) => {
      const msgItem: ChatMessageItemData = {
        ...incoming,
        id: incoming.id || `msg-${Date.now()}-${Math.random().toString(36).substring(7)}`,
        status: "sent",
      };

      const isOwn = incoming.senderType === currentUserType;
      const shouldScroll = shouldAutoScrollOnNewMessage({
        scrollOffset: scrollOffsetRef.current,
        threshold: 80,
        isOwnMessage: isOwn,
      });

      setMessages((prev) => [msgItem, ...prev]);

      if (shouldScroll) {
        flashListRef.current?.scrollToIndex({ index: 0, animated: true });
        setHasNewMessageBelow(false);
      } else {
        setHasNewMessageBelow(true);
      }
    },
    [currentUserType]
  );

  const handleSend = useCallback(async () => {
    const text = draft.trim();
    if (!canSendMessage(text)) return;

    haptic.light();
    chatDraftManager.clearDraft(orderId);
    setDraft("");

    const localId = `local-${Date.now()}`;
    const newMsg: ChatMessageItemData = {
      id: localId,
      orderId,
      senderId: typeof currentUserId === "number" ? currentUserId : 1,
      senderType: currentUserType,
      message: text,
      timestamp: new Date().toISOString(),
      status: "pending",
    };

    // Prepend to inverted list
    setMessages((prev) => [newMsg, ...prev]);
    flashListRef.current?.scrollToIndex({ index: 0, animated: true });
    setHasNewMessageBelow(false);

    try {
      if (onSendMessage) {
        const ok = await onSendMessage(text);
        setMessages((prev) =>
          prev.map((m) => (m.id === localId ? { ...m, status: ok !== false ? "sent" : "error" } : m))
        );
      } else {
        // Fallback simulation
        setTimeout(() => {
          setMessages((prev) =>
            prev.map((m) => (m.id === localId ? { ...m, status: "sent" } : m))
          );
        }, 300);
      }
    } catch {
      setMessages((prev) =>
        prev.map((m) => (m.id === localId ? { ...m, status: "error" } : m))
      );
    }
  }, [draft, orderId, currentUserId, currentUserType, onSendMessage]);

  const handleRetry = useCallback(
    async (messageId: string) => {
      const target = messages.find((m) => m.id === messageId);
      if (!target) return;
      setMessages((prev) =>
        prev.map((m) => (m.id === messageId ? { ...m, status: "pending" } : m))
      );
      try {
        if (onSendMessage) {
          const ok = await onSendMessage(target.message);
          setMessages((prev) =>
            prev.map((m) => (m.id === messageId ? { ...m, status: ok !== false ? "sent" : "error" } : m))
          );
        }
      } catch {
        setMessages((prev) =>
          prev.map((m) => (m.id === messageId ? { ...m, status: "error" } : m))
        );
      }
    },
    [messages, onSendMessage]
  );

  const handleQuickChipPress = useCallback(
    (chipText: string) => {
      haptic.selection();
      handleDraftChange(chipText);
    },
    [handleDraftChange]
  );

  const handleCall = useCallback(() => {
    if (onCall && partnerPhone) {
      onCall(partnerPhone);
    } else if (partnerPhone) {
      Linking.openURL(`tel:${partnerPhone}`);
    }
  }, [partnerPhone, onCall]);

  const handleScroll = useCallback((event: any) => {
    const offsetY = event.nativeEvent.contentOffset.y;
    scrollOffsetRef.current = offsetY;
    if (offsetY <= 40) {
      setHasNewMessageBelow(false);
    }
  }, []);

  const renderItem = useCallback(
    ({ item }: { item: ChatMessageItemData }) => {
      const isOwn = item.senderType === currentUserType;
      return <ChatMessageBubble item={item} isOwn={isOwn} onRetry={handleRetry} />;
    },
    [currentUserType, handleRetry]
  );

  // Quick Chips bar placed inside StickyComposer so it rides with the keyboard
  const quickChipsHeader = useMemo(() => {
    if (!quickMessages || quickMessages.length === 0) return null;
    return (
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        className="py-2 px-3 flex-row gap-2"
        contentContainerStyle={{ paddingRight: 16 }}
      >
        {quickMessages.map((text, idx) => (
          <TouchableOpacity
            key={idx}
            activeOpacity={0.75}
            onPress={() => handleQuickChipPress(text)}
            className="bg-dark-surface border border-dark-border px-3 py-1.5 rounded-full mr-2"
          >
            <Text className="text-gray-300 text-xs font-semibold">{text}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    );
  }, [quickMessages, handleQuickChipPress]);

  const isSendDisabled = !canSendMessage(draft);

  return (
    <SafeAreaView className="flex-1 bg-dark" edges={["top"]}>
      {/* Top Header */}
      <View className="px-4 py-3 flex-row items-center justify-between border-b border-dark-border/80 bg-dark-card/90">
        <View className="flex-row items-center gap-3">
          {onBack && (
            <TouchableOpacity
              onPress={onBack}
              className="w-9 h-9 rounded-full bg-dark-surface border border-dark-border items-center justify-center"
            >
              <ArrowLeft size={18} color="#FFFFFF" />
            </TouchableOpacity>
          )}
          <View>
            <Text className="text-white font-extrabold text-base tracking-tight">
              {partnerName}
            </Text>
            <Text className="text-lime-400 font-semibold text-xs">
              {partnerRole === "DRIVER"
                ? "Tài xế giao hàng"
                : partnerRole === "RESTAURANT"
                ? "Nhà hàng đối tác"
                : "Khách hàng"} • Đơn #{orderId}
            </Text>
          </View>
        </View>

        {partnerPhone ? (
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={handleCall}
            className="w-10 h-10 rounded-full bg-lime-500/20 border border-lime-500/40 items-center justify-center"
          >
            <Phone size={18} color="#84CC16" />
          </TouchableOpacity>
        ) : null}
      </View>

      {/* Message List (Inverted FlashList: index 0 is at bottom) */}
      <View className="flex-1 relative">
        <List
          ref={flashListRef}
          data={messages}
          keyExtractor={(item) => item.id}
          inverted={true}
          estimatedItemSize={64}
          renderItem={renderItem}
          keyboardDismissMode="on-drag"
          onScroll={handleScroll}
          scrollEventThrottle={32}
          contentContainerStyle={{ paddingVertical: 12 }}
          showsVerticalScrollIndicator={false}
        />

        {/* Floating New Message Pill */}
        {hasNewMessageBelow ? (
          <View className="absolute bottom-3 left-0 right-0 items-center z-40 pointer-events-box-none">
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={() => {
                flashListRef.current?.scrollToIndex({ index: 0, animated: true });
                setHasNewMessageBelow(false);
              }}
              className="bg-lime-500 px-4 py-2 rounded-full shadow-xl flex-row items-center gap-1.5 border border-lime-400"
            >
              <Text className="text-black font-extrabold text-xs">↓ Có tin nhắn mới</Text>
            </TouchableOpacity>
          </View>
        ) : null}
      </View>

      {/* Bottom Sticky Composer */}
      <StickyComposer headerAction={quickChipsHeader}>
        <View className="flex-row items-end gap-2">
          <View className="flex-1 bg-dark-surface border border-dark-border rounded-3xl px-4 py-2 min-h-[44px] max-h-[120px] justify-center">
            <TextInput
              value={draft}
              onChangeText={handleDraftChange}
              placeholder="Nhập tin nhắn..."
              placeholderTextColor="#71717A"
              multiline
              className="text-white text-sm max-h-[104px] py-1"
              style={{
                textAlignVertical: "center",
                paddingTop: Platform.OS === "ios" ? 4 : 2,
                paddingBottom: Platform.OS === "ios" ? 4 : 2,
              }}
            />
          </View>

          <TouchableOpacity
            disabled={isSendDisabled}
            onPress={handleSend}
            activeOpacity={0.8}
            className={cn(
              "w-11 h-11 rounded-full items-center justify-center transition-all",
              isSendDisabled ? "bg-dark-border opacity-50" : "bg-lime-500 shadow-md"
            )}
          >
            <Send size={18} color={isSendDisabled ? "#71717A" : "#000000"} />
          </TouchableOpacity>
        </View>
      </StickyComposer>
    </SafeAreaView>
  );
};

export default OrderChatView;
