import React, { useEffect, useMemo, useState } from "react";
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AnimatePresence, ArrowLeft, BellRing, LayoutGrid, MotiView, Truck, type LucideIcon } from "@repo/ui";
import { ChatListSheet } from "@/features/messages/components/ChatListSheet";
import MessageDetail from "@/features/messages/components/MessageDetail";
import MessageList from "@/features/messages/components/MessageList";
import { MessageItemShimmer } from "@/features/messages/components/MessageShimmers";
import RecentOrdersList from "@/features/messages/components/RecentOrdersList";
import type { ChatSession } from "@/features/messages/data/mockMessages";
import { useOrderLastMessages } from "@/features/messages/hooks/useOrderLastMessages";
import { useUnreadMessageCount } from "@/features/messages/hooks/useUnreadMessageCount";
import { pendingOpenOrder } from "@/features/orders/components/CurrentOrdersDrawer";
import { useCurrentOrders } from "@/features/orders/hooks/useCurrentOrders";
import { useMobileBackHandler } from "@/hooks/useMobileBackHandler";
import { useUIStore } from "@/store/uiStore";

type Tab = "ALL" | "driver" | "system";

const STATUS_FILTERS: { value: Tab; label: string; icon: LucideIcon }[] = [
  { value: "ALL", label: "All", icon: LayoutGrid },
  { value: "driver", label: "Drivers", icon: Truck },
  { value: "system", label: "System", icon: BellRing },
];

export default function MessagesPage() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { orderId: orderIdParam, from: fromParam } = useLocalSearchParams<{ orderId?: string; from?: string }>();
  const setReopenOrders = useUIStore((s) => s.setReopenOrders);

  const [activeTab, setActiveTab] = useState<Tab>("ALL");
  const [activeChatId, setActiveChatId] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const { orders, isLoading, refresh } = useCurrentOrders();
  const { unreadCounts } = useUnreadMessageCount();
  const { lastMessages } = useOrderLastMessages(orders);

  // Deep link: /messages?orderId=123
  useEffect(() => {
    if (orderIdParam) setActiveChatId(`order_${orderIdParam}`);
  }, [orderIdParam]);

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
                ? new Date(o.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
                : "Now",
            unreadCount: unreadCounts[key] || 0,
            messages: [],
          };
        }),
    [orders, unreadCounts, lastMessages],
  );

  const filteredChats = allChats.filter((c) => activeTab === "ALL" || c.type === activeTab);
  const activeChat = allChats.find((c) => c.id === activeChatId) || null;

  const handleBack = () => {
    if (orderIdParam) {
      // Return to the page underneath, with the orders drawer the chat was opened from
      if (fromParam === "detail") pendingOpenOrder.id = Number(orderIdParam);
      if (fromParam === "detail" || fromParam === "card") setReopenOrders(true);
      router.back();
    } else {
      setActiveChatId(null);
    }
  };

  useMobileBackHandler(!!activeChatId, handleBack);

  return (
    <View className="flex-1 bg-[#F7F7F7] overflow-hidden">
      <ScrollView
        className="flex-1"
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={async () => {
              setRefreshing(true);
              await refresh();
              setRefreshing(false);
            }}
            tintColor="#78C841"
            colors={["#78C841"]}
            progressViewOffset={insets.top}
          />
        }
        contentContainerStyle={{ paddingTop: insets.top, paddingBottom: 420 }}
      >
        <View className="px-3 py-3 flex-row items-center gap-3">
          <Pressable
            onPress={() => router.back()}
            accessibilityLabel="Back"
            className="w-10 h-10 rounded-full bg-white border border-gray-100 items-center justify-center active:scale-90"
            style={{ boxShadow: "0 1px 2px rgba(0,0,0,0.05)" }}
          >
            <ArrowLeft size={20} color="#374151" />
          </Pressable>
          <Text className="text-2xl font-anton font-bold text-[#1A1A1A] uppercase tracking-tight">MESSAGES</Text>
        </View>

        <RecentOrdersList onSelectChat={setActiveChatId} />
      </ScrollView>

      <ChatListSheet>
        <View className="px-6 py-4 flex-row items-center justify-center gap-2">
          {STATUS_FILTERS.map((f) => {
            const active = activeTab === f.value;
            const Icon = f.icon;
            return (
              <Pressable
                key={f.value}
                onPress={() => {
                  setActiveTab(f.value);
                  setActiveChatId(null);
                }}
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
            <MessageList chats={filteredChats} activeChatId={activeChatId} onSelectChat={setActiveChatId} />
          </MotiView>
        )}
      </ChatListSheet>

      <AnimatePresence>
        {activeChat && (
          <MotiView
            key={activeChat.id}
            from={{ opacity: 0, translateX: 30 }}
            animate={{ opacity: 1, translateX: 0 }}
            exit={{ opacity: 0, translateX: 30 }}
            transition={{ type: "timing", duration: 250 }}
            style={StyleSheet.absoluteFill}
          >
            <MessageDetail chat={activeChat} onBack={handleBack} />
          </MotiView>
        )}
      </AnimatePresence>
    </View>
  );
}
