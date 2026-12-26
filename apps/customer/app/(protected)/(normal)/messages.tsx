import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ScrollView, Text, View } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ArrowLeft, BellRing, LayoutGrid, MotiView, Truck, type LucideIcon, Pressable } from "@repo/ui";
import { PullToRefresh } from "@/components/ui/PullToRefresh";
import ChatLayer, { type ChatLayerHandle } from "@/features/messages/components/ChatLayer";
import { ChatListSheet } from "@/features/messages/components/ChatListSheet";
import MessageList from "@/features/messages/components/MessageList";
import { MessageItemShimmer } from "@/features/messages/components/MessageShimmers";
import RecentOrdersList from "@/features/messages/components/RecentOrdersList";
import type { ChatSession } from "@/features/messages/data/mockMessages";
import { useOrderLastMessages } from "@/features/messages/hooks/useOrderLastMessages";
import { useUnreadMessageCount } from "@/features/messages/hooks/useUnreadMessageCount";
import { pendingOpenOrder } from "@/features/orders/components/CurrentOrdersDrawer";
import { useCurrentOrders } from "@/features/orders/hooks/useCurrentOrders";
import { useUIStore } from "@/store/uiStore";
import { useGoBack } from "@/hooks/useGoBack";

type Tab = "ALL" | "driver" | "system";

const STATUS_FILTERS: { value: Tab; label: string; icon: LucideIcon }[] = [
  { value: "ALL", label: "All", icon: LayoutGrid },
  { value: "driver", label: "Drivers", icon: Truck },
  { value: "system", label: "System", icon: BellRing },
];

export default function MessagesPage() {
  const goBack = useGoBack();
  const insets = useSafeAreaInsets();
  const { orderId: orderIdParam, from: fromParam } = useLocalSearchParams<{
    orderId?: string;
    from?: string;
  }>();
  const setReopenOrders = useUIStore((s) => s.setReopenOrders);

  const [activeTab, setActiveTab] = useState<Tab>("ALL");
  // Keeps to itself which chat is open: the lists behind it do not change by it
  const chat = useRef<ChatLayerHandle>(null);
  const openChat = useCallback((id: string) => chat.current?.open(id), []);

  const { orders, isLoading, refresh } = useCurrentOrders();
  const { unreadCounts } = useUnreadMessageCount();
  const { lastMessages } = useOrderLastMessages(orders);

  // Deep link: /messages?orderId=123
  useEffect(() => {
    if (orderIdParam) openChat(`order_${orderIdParam}`);
  }, [orderIdParam, openChat]);

  // One chat per active order that already has a driver
  const allChats = useMemo<ChatSession[]>(
    () =>
      orders
        .filter((o) => o.driver)
        .map((o) => {
          const key = `order_${o.id}`;
          const last = lastMessages[key];
          return {
            id: key,
            type: "driver" as const,
            partnerId: `driver_${o.driver?.id}`,
            partnerName: o.driver?.name || "Driver",
            partnerAvatar: o.driver?.avatarUrl,
            lastMessage: last ? last.text : "Active delivery chat room",
            lastMessageTime: last
              ? last.time
              : o.createdAt
                ? new Date(o.createdAt).toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                  })
                : "Now",
            unreadCount: unreadCounts[key] || 0,
            messages: [],
          };
        }),
    [orders, unreadCounts, lastMessages],
  );

  const filteredChats = useMemo(
    () => allChats.filter((c) => activeTab === "ALL" || c.type === activeTab),
    [allChats, activeTab],
  );

  /** Return to the page underneath, with the orders drawer the chat was opened from. */
  const leaveLinkedChat = () => {
    if (fromParam === "detail") pendingOpenOrder.id = Number(orderIdParam);
    if (fromParam === "detail" || fromParam === "card") setReopenOrders(true);
    goBack();
  };

  return (
    <View className="flex-1 bg-[#F7F7F7] overflow-hidden">
      <ScrollView
        className="flex-1"
        showsVerticalScrollIndicator={false}
        refreshControl={<PullToRefresh onRefresh={refresh} />}
        contentContainerStyle={{ paddingTop: insets.top, paddingBottom: 420 }}
      >
        <View className="px-3 py-3 flex-row items-center gap-3">
          <Pressable
            onPress={goBack}
            accessibilityLabel="Back"
            className="w-10 h-10 rounded-full bg-white border border-gray-100 items-center justify-center active:scale-90"
            style={{ boxShadow: "0 1px 2px rgba(0,0,0,0.05)" }}
          >
            <ArrowLeft size={20} color="#374151" />
          </Pressable>
          <Text className="text-2xl font-anton font-bold text-[#1A1A1A] uppercase tracking-tight">MESSAGES</Text>
        </View>

        <RecentOrdersList onSelectChat={openChat} />
      </ScrollView>

      <ChatListSheet>
        <View className="px-6 py-4 flex-row items-center justify-center gap-2">
          {STATUS_FILTERS.map((f) => {
            const active = activeTab === f.value;
            const Icon = f.icon;
            return (
              <Pressable
                key={f.value}
                sound="tap"
                onPress={() => setActiveTab(f.value)}
                className={`px-4 h-8 rounded-full flex-row items-center gap-2 active:scale-95 ${active ? "bg-[#1A1A1A]" : "bg-gray-100"}`}
                style={active ? { boxShadow: "0 10px 15px -3px rgba(0,0,0,0.1)" } : undefined}
              >
                <Icon size={14} strokeWidth={2.5} color={active ? "#fff" : "#6B7280"} />
                <Text className={`text-[11px] font-bold ${active ? "text-white" : "text-gray-500"}`}>{f.label}</Text>
              </Pressable>
            );
          })}
        </View>

        {isLoading ? (
          <MessageItemShimmer />
        ) : (
          <MotiView
            key={activeTab}
            from={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ type: "timing", duration: 250 }}
          >
            <MessageList chats={filteredChats} onSelectChat={openChat} />
          </MotiView>
        )}
      </ChatListSheet>

      <ChatLayer ref={chat} chats={allChats} onLeave={orderIdParam ? leaveLinkedChat : undefined} />
    </View>
  );
}
