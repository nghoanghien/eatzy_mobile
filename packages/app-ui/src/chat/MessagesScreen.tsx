import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { OrderResponse } from "@repo/types";
import { ArrowLeft, BellRing, LayoutGrid, MotiView, Pressable, Truck, User } from "@repo/ui";
import { PullToRefresh } from "../ui/PullToRefresh";
import { useIsTablet } from "../ui/wide";
import { ChatLayer, type ChatLayerHandle } from "./ChatLayer";
import { ChatListSheet } from "./ChatListSheet";
import { useChatFeedStore } from "./feed";
import { chatHost, chatWords, hasChat, partnerOf } from "./host";
import { linkedChat } from "./MessagesLayer";
import { MessageItemShimmer } from "./MessageShimmers";
import { MessageList } from "./MessageList";
import { RecentOrdersList } from "./RecentOrdersList";
import { sessionOf, type SystemFeed } from "./system";
import { chatIdOf, type ChatSession } from "./types";
import { WideMessages } from "./WideMessages";

/** By then the page is out of sight. */
const LEFT_MS = 400;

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
  /** What Eatzy itself has to say: a chat of its own, below those of the orders. */
  system?: SystemFeed;
  /** On a tablet: what the bar of the app itself takes away at both sides of the top row. */
  barSides?: [left: number, right: number];
  /** Built ahead and out of sight, see `MessagesLayer`. */
  isAway?: boolean;
}

/** Active orders on top, and over them a sheet with the conversations. */
export function MessagesScreen({
  orders,
  isLoading,
  isError,
  onRefresh,
  onBack,
  orderId,
  onLeaveChat,
  system,
  barSides,
  isAway,
}: MessagesScreenProps) {
  const insets = useSafeAreaInsets();
  const isTablet = useIsTablet();
  const [tab, setTab] = useState<Tab>("all");
  const unread = useChatFeedStore((s) => s.unread);
  const last = useChatFeedStore((s) => s.last);
  // Keeps to itself which chat is open: the lists behind it do not change by it
  const chat = useRef<ChatLayerHandle>(null);
  const openChat = useCallback((id: string) => chat.current?.open(id), []);

  const partners = useMemo<ChatSession[]>(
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
  const chats = useMemo(() => {
    const eatzy = sessionOf(system);
    return eatzy ? [...partners, eatzy] : partners;
  }, [partners, system]);
  const shown = useMemo(() => chats.filter((c) => tab === "all" || c.type === tab), [chats, tab]);

  const hasLinked = !!orderId && chats.some((c) => c.id === chatIdOf(orderId));
  /** Opened at the tap already. */
  const openedId = useRef<number | null>(null);
  useEffect(() => {
    if (!orderId || !hasLinked || isAway) return;
    if (openedId.current !== orderId) openChat(chatIdOf(orderId));
    openedId.current = null;
  }, [hasLinked, orderId, openChat, isAway]);
  const known = useRef(chats);
  known.current = chats;
  useEffect(() => {
    if (isAway === undefined) return;
    linkedChat.open = (id) => {
      if (!known.current.some((c) => c.id === chatIdOf(id))) return;
      openedId.current = id;
      openChat(chatIdOf(id));
    };
    return () => {
      linkedChat.open = null;
    };
  }, [isAway === undefined, openChat]); // eslint-disable-line react-hooks/exhaustive-deps
  // The next visit starts with the list
  useEffect(() => {
    if (!isAway) return;
    const timer = setTimeout(() => chat.current?.close(), LEFT_MS);
    return () => clearTimeout(timer);
  }, [isAway]);

  const tabs = [
    { value: "all", label: "All", icon: LayoutGrid },
    { value: "partner", label: chatWords().partners, icon: chatHost().role === "DRIVER" ? User : Truck },
    { value: "system", label: "System", icon: BellRing },
  ] as const;

  const leaveOf = orderId ? (onLeaveChat ?? onBack) : undefined;

  if (isTablet)
    return (
      <WideMessages
        tabs={tabs}
        tab={tab}
        onTab={setTab}
        chats={chats}
        shown={shown}
        isLoading={isLoading}
        onRefresh={onRefresh}
        onBack={onBack}
        barSides={barSides}
        layer={chat}
        onLeave={leaveOf}
        system={system}
      />
    );
  return (
    <View className="flex-1 overflow-hidden bg-[#F7F7F7]">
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
            <MessageList chats={shown} onSelectChat={openChat} />
          </MotiView>
        )}
      </ChatListSheet>
      <ChatLayer ref={chat} chats={chats} system={system} onLeave={leaveOf} />
    </View>
  );
}
