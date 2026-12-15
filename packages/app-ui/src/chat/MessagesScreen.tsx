import React, { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { OrderResponse } from "@repo/types";
import { ArrowLeft, BellRing, LayoutGrid, MessageSquareText, MotiView, Pressable, Truck, User } from "@repo/ui";
import { PullToRefresh } from "../ui/PullToRefresh";
import { useIsTablet } from "../ui/wide";
import { ChatLayer, type ChatLayerHandle } from "./ChatLayer";
import { ChatListSheet } from "./ChatListSheet";
import { useChatFeedStore } from "./feed";
import { chatHost, chatWords, hasChat, partnerOf } from "./host";
import { MessageItemShimmer } from "./MessageShimmers";
import { MessageList } from "./MessageList";
import { RecentOrdersList } from "./RecentOrdersList";
import { chatIdOf, type ChatSession } from "./types";

type Tab = "all" | ChatSession["type"];

const timeOf = (iso?: string) =>
  iso ? new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "Now";

interface MessagesScreenProps {
  /** The active orders: each has a chat as soon as it has a driver. */
  orders: OrderResponse[];
  isLoading: boolean;
  isError: boolean;
  onRefresh: () => Promise<unknown>;
  onBack: () => void;
  /** Opens this chat right away. Its back button then leaves the page. */
  orderId?: number;
  onLeaveChat?: () => void;
  /** What Eatzy itself has to say. None when there is nothing. */
  notices?: ReactNode;
}

/** Of the list, where a tablet shows the open chat next to it. */
const LIST_WIDTH = 380;

/** Active orders on top, and over them a sheet with the conversations. */
export function MessagesScreen({
  orders,
  isLoading,
  isError,
  onRefresh,
  onBack,
  orderId,
  onLeaveChat,
  notices,
}: MessagesScreenProps) {
  const insets = useSafeAreaInsets();
  const isTablet = useIsTablet();
  const [tab, setTab] = useState<Tab>("all");
  const unread = useChatFeedStore((s) => s.unread);
  const last = useChatFeedStore((s) => s.last);
  // Keeps to itself which chat is open: the lists behind it do not change by it
  const chat = useRef<ChatLayerHandle>(null);
  const openChat = useCallback((id: string) => chat.current?.open(id), []);

  const chats = useMemo<ChatSession[]>(
    () =>
      orders.filter(hasChat).map((order) => {
        const partner = partnerOf(order);
        return {
          id: chatIdOf(order.id),
          type: "partner",
          partnerName: partner?.name || chatWords().fallbackName,
          partnerAvatar: partner?.avatarUrl,
          lastMessage: last[order.id]?.text ?? "Active delivery chat room",
          lastMessageTime: last[order.id]?.time ?? timeOf(order.createdAt),
          unreadCount: unread[order.id] ?? 0,
        };
      }),
    [last, orders, unread],
  );
  const shown = useMemo(() => chats.filter((c) => tab === "all" || c.type === tab), [chats, tab]);

  const hasLinked = !!orderId && chats.some((c) => c.id === chatIdOf(orderId));
  useEffect(() => {
    if (orderId && hasLinked) openChat(chatIdOf(orderId));
  }, [hasLinked, orderId, openChat]);

  const tabs = [
    { value: "all", label: "All", icon: LayoutGrid },
    { value: "partner", label: chatWords().partners, icon: chatHost().role === "DRIVER" ? User : Truck },
    { value: "system", label: "System", icon: BellRing },
  ] as const;

  const list = (
    <>
      <ScrollView
        className="flex-1"
        showsVerticalScrollIndicator={false}
        refreshControl={<PullToRefresh onRefresh={onRefresh} />}
        contentContainerStyle={{ paddingTop: insets.top, paddingBottom: 420 }}
      >
        <View className="flex-row items-center gap-3 px-3 py-3">
          <Pressable
            onPress={onBack}
            accessibilityLabel="Back"
            className="h-10 w-10 items-center justify-center rounded-full border border-gray-100 bg-white active:scale-90"
            style={{ boxShadow: "0 1px 2px rgba(0,0,0,0.05)" }}
          >
            <ArrowLeft size={20} color="#374151" />
          </Pressable>
          <Text className="font-anton text-2xl font-bold uppercase tracking-tight text-[#1A1A1A]">MESSAGES</Text>
        </View>
        <RecentOrdersList orders={orders} isLoading={isLoading} isError={isError} onSelectChat={openChat} />
      </ScrollView>

      <ChatListSheet>
        <View className="flex-row items-center justify-center gap-2 px-6 py-4">
          {tabs.map(({ value, label, icon: Icon }) => {
            const isActive = tab === value;
            return (
              <Pressable
                key={value}
                sound="tap"
                onPress={() => setTab(value)}
                className={`h-8 flex-row items-center gap-2 rounded-full px-4 active:scale-95 ${isActive ? "bg-[#1A1A1A]" : "bg-gray-100"}`}
                style={isActive ? { boxShadow: "0 10px 15px -3px rgba(0,0,0,0.1)" } : undefined}
              >
                <Icon size={14} strokeWidth={2.5} color={isActive ? "#fff" : "#6B7280"} />
                <Text className={`text-[11px] font-bold ${isActive ? "text-white" : "text-gray-500"}`}>{label}</Text>
              </Pressable>
            );
          })}
        </View>
        {isLoading ? (
          <MessageItemShimmer />
        ) : (
          <MotiView
            key={tab}
            from={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ type: "timing", duration: 250 }}
          >
            {shown.length > 0 || tab === "partner" || !notices ? (
              <MessageList chats={shown} onSelectChat={openChat} />
            ) : null}
            {tab === "partner" ? null : notices}
          </MotiView>
        )}
      </ChatListSheet>
    </>
  );
  const layer = <ChatLayer ref={chat} chats={chats} onLeave={orderId ? (onLeaveChat ?? onBack) : undefined} />;

  if (isTablet)
    return (
      <View className="flex-1 flex-row bg-[#F7F7F7]">
        <View className="overflow-hidden" style={{ width: LIST_WIDTH }}>
          {list}
        </View>
        <View className="flex-1 items-center justify-center overflow-hidden border-l border-gray-200/70 bg-[#F9FAFB]">
          <View className="h-20 w-20 items-center justify-center rounded-[32px] bg-gray-200/60">
            <MessageSquareText size={32} color="#9CA3AF" />
          </View>
          <Text className="mt-5 text-lg font-bold text-[#1A1A1A]">Your messages</Text>
          <Text className="mt-1 text-sm font-medium text-gray-400">Choose a chat on the left to read it here</Text>
          {layer}
        </View>
      </View>
    );
  return (
    <View className="flex-1 overflow-hidden bg-[#F7F7F7]">
      {list}
      {layer}
    </View>
  );
}
