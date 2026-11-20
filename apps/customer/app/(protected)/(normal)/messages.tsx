import React, { useEffect, useMemo, useState } from "react";
import { Pressable, RefreshControl, ScrollView, Text, View, useWindowDimensions } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, { runOnJS, useAnimatedStyle, useSharedValue, withSpring } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AnimatePresence, ArrowLeft, BellRing, LayoutGrid, MotiView, Truck, type LucideIcon } from "@repo/ui";
import MessageDetail from "@/features/messages/components/MessageDetail";
import MessageList from "@/features/messages/components/MessageList";
import RecentOrdersList from "@/features/messages/components/RecentOrdersList";
import type { ChatSession } from "@/features/messages/data/mockMessages";
import { useOrderLastMessages } from "@/features/messages/hooks/useOrderLastMessages";
import { useUnreadMessageCount } from "@/features/messages/hooks/useUnreadMessageCount";
import { useCurrentOrders } from "@/features/orders/hooks/useCurrentOrders";
import { useMobileBackHandler } from "@/hooks/useMobileBackHandler";
import { useUIStore } from "@/store/uiStore";

type Tab = "ALL" | "driver" | "system";

const STATUS_FILTERS: { value: Tab; label: string; icon: LucideIcon }[] = [
  { value: "ALL", label: "All", icon: LayoutGrid },
  { value: "driver", label: "Drivers", icon: Truck },
  { value: "system", label: "System", icon: BellRing },
];

const SNAP_MINIMIZED = 325;

export default function MessagesPage() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const { orderId: orderIdParam, from: fromParam } = useLocalSearchParams<{ orderId?: string; from?: string }>();
  const setBottomNavVisible = useUIStore((s) => s.setBottomNavVisible);
  const setOrdersDrawerOpen = useUIStore((s) => s.setOrdersDrawerOpen);

  const [activeTab, setActiveTab] = useState<Tab>("ALL");
  const [activeChatId, setActiveChatId] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [expanded, setExpanded] = useState(false);

  const { orders, refresh } = useCurrentOrders();
  const { unreadCounts } = useUnreadMessageCount();
  const { lastMessages } = useOrderLastMessages(orders);

  // The nav bar never shows on the messages screen
  useEffect(() => {
    setBottomNavVisible(false);
    return () => setBottomNavVisible(true);
  }, [setBottomNavVisible]);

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
    [orders, unreadCounts, lastMessages]
  );

  const filteredChats = allChats.filter((c) => activeTab === "ALL" || c.type === activeTab);
  const activeChat = allChats.find((c) => c.id === activeChatId) || null;

  const handleBack = () => {
    if (orderIdParam) {
      if (fromParam === "detail" || fromParam === "card") {
        setOrdersDrawerOpen(true);
        router.replace("/home");
      } else {
        router.back();
      }
    } else {
      setActiveChatId(null);
    }
  };

  useMobileBackHandler(!!activeChatId, handleBack);

  // ----- Draggable list sheet -----
  const minY = Math.min(SNAP_MINIMIZED, height * 0.45);
  const ty = useSharedValue(minY);
  const startY = useSharedValue(0);
  const pan = Gesture.Pan()
    .onStart(() => {
      startY.value = ty.value;
    })
    .onUpdate((e) => {
      ty.value = Math.min(Math.max(startY.value + e.translationY, 0), minY);
    })
    .onEnd((e) => {
      const up = e.velocityY < -200 || (ty.value < minY / 2 && e.velocityY < 200);
      ty.value = withSpring(up ? 0 : minY, { damping: 35, stiffness: 350 });
      runOnJS(setExpanded)(up);
    });
  const sheetStyle = useAnimatedStyle(() => ({ transform: [{ translateY: ty.value }] }));

  if (activeChat) {
    return (
      <AnimatePresence>
        <MotiView key="detail" from={{ opacity: 0, translateX: 40 }} animate={{ opacity: 1, translateX: 0 }} className="flex-1">
          <MessageDetail chat={activeChat} onBack={handleBack} />
        </MotiView>
      </AnimatePresence>
    );
  }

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
            progressViewOffset={insets.top}
          />
        }
        contentContainerStyle={{ paddingTop: insets.top + 8, paddingBottom: 420 }}
      >
        <View className="px-3 py-3 flex-row items-center gap-3">
          <Pressable
            onPress={() => router.back()}
            className="w-10 h-10 rounded-full bg-white border border-gray-100 items-center justify-center active:scale-90"
          >
            <ArrowLeft size={20} color="#374151" />
          </Pressable>
          <Text className="text-2xl font-anton font-bold text-[#1A1A1A] uppercase" style={{ letterSpacing: -0.3 }}>MESSAGES</Text>
        </View>

        <RecentOrdersList onSelectChat={setActiveChatId} />
      </ScrollView>

      {/* Overlapping conversation list */}
      <Animated.View
        style={[sheetStyle, { top: 0, height: height - insets.top }]}
        className="absolute inset-x-0 z-30 bg-white/80 rounded-t-[46px] border-t border-white/50 overflow-hidden"
      >
        <GestureDetector gesture={pan}>
          <View className="w-full h-8 items-center justify-center pt-2">
            <View className="w-12 h-1.5 bg-gray-200/80 rounded-full" />
          </View>
        </GestureDetector>

        <View className="px-6 py-3 flex-row items-center justify-center gap-2">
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
                className={`px-4 py-2 rounded-full flex-row items-center gap-2 active:scale-95 ${active ? "bg-[#1A1A1A]" : "bg-gray-100"}`}
              >
                <Icon size={14} strokeWidth={2.5} color={active ? "#fff" : "#6B7280"} />
                <Text className={`text-[11px] font-bold ${active ? "text-white" : "text-gray-500"}`}>{f.label}</Text>
              </Pressable>
            );
          })}
        </View>

        <ScrollView scrollEnabled={expanded} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: insets.bottom + 120 }}>
          <MessageList chats={filteredChats} activeChatId={activeChatId} onSelectChat={setActiveChatId} />
        </ScrollView>
      </Animated.View>
    </View>
  );
}
