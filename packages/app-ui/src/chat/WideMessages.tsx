import React, { useRef, useState, type ReactNode } from "react";
import { ScrollView, Text, View, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ArrowLeft, MessageSquare, MotiView, Pressable, RotateCcw, Search, X, type LucideIcon } from "@repo/ui";
import { EmptyState } from "../ui/EmptyState";
import { PullToRefresh } from "../ui/PullToRefresh";
import { SearchField } from "../ui/SearchField";
import { ChatLayer, type ChatLayerHandle } from "./ChatLayer";
import { MessageItemShimmer } from "./MessageShimmers";
import { MessageList } from "./MessageList";
import { PANE_BOTTOM } from "./pane";
import type { ChatSession } from "./types";

const BAR = 72;
const SIDE = 32;
/** With less than this for the row at the top, only the chosen tab says what it is. */
const ROOMY = 640;

export interface MessageTab<T extends string> {
  value: T;
  label: string;
  icon: LucideIcon;
}

interface WideMessagesProps<T extends string> {
  tabs: readonly MessageTab<T>[];
  tab: T;
  onTab: (tab: T) => void;
  chats: ChatSession[];
  shown: ChatSession[];
  isLoading: boolean;
  onRefresh: () => Promise<unknown>;
  onBack: () => void;
  /** What the bar of the app itself takes away at the left and right of the top row. Without one there is a way back. */
  barSides?: [left: number, right: number];
  layer: React.RefObject<ChatLayerHandle>;
  onLeave?: () => void;
  notices?: ReactNode;
}

/** The chats at the left and the open one in a card of its own at the right, under one row with the tabs (web). */
export function WideMessages<T extends string>({
  tabs,
  tab,
  onTab,
  chats,
  shown,
  isLoading,
  onRefresh,
  onBack,
  barSides,
  layer,
  onLeave,
  notices,
}: WideMessagesProps<T>) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const [query, setQuery] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);
  const words = query.trim().toLowerCase();
  const found = words ? shown.filter((c) => `${c.partnerName} ${c.lastMessage}`.toLowerCase().includes(words)) : shown;
  const [left, right] = barSides ?? [SIDE, SIDE];
  const isRoomy = width - left - right >= ROOMY;
  const openChat = useRef((id: string) => layer.current?.open(id)).current;
  const isEmpty = !isLoading && found.length === 0 && !notices;

  return (
    <View className="flex-1 bg-[#F7F7F7]" style={{ paddingTop: insets.top }}>
      <View
        className="flex-row items-center justify-center"
        style={{ height: BAR, paddingLeft: left, paddingRight: right, gap: isRoomy ? 32 : 12 }}
      >
        {barSides ? null : (
          <View className="flex-1 flex-row items-center gap-3">
            <Pressable
              onPress={onBack}
              accessibilityLabel="Back"
              className="h-11 w-11 items-center justify-center rounded-full border border-gray-100 bg-white active:scale-90"
              style={{ boxShadow: "0 1px 2px rgba(0,0,0,0.05)" }}
            >
              <ArrowLeft size={20} color="#374151" />
            </Pressable>
            <Text className="font-anton text-2xl font-bold uppercase tracking-tight text-[#1A1A1A]">Messages</Text>
          </View>
        )}
        <View className="flex-row items-center gap-2">
          {tabs.map(({ value, label, icon: Icon }) => {
            const isActive = tab === value;
            const isAll = value === "all";
            return (
              <Pressable
                key={value}
                sound="tap"
                accessibilityLabel={label}
                onPress={() => {
                  onTab(value);
                  layer.current?.close();
                }}
                className={`h-11 flex-row items-center justify-center gap-2 rounded-full active:scale-95 ${
                  isRoomy || isActive ? "px-5" : "w-11"
                } ${isActive ? (isAll ? "bg-[#1A1A1A]" : "bg-primary") : "bg-gray-200/40"}`}
                style={
                  isActive
                    ? { boxShadow: `0 10px 15px -3px ${isAll ? "rgba(0,0,0,0.1)" : "rgba(120,200,65,0.2)"}` }
                    : undefined
                }
              >
                <Icon size={16} strokeWidth={2.4} color={isActive ? "#fff" : "#6B7280"} />
                {isRoomy || isActive ? (
                  <Text className={`text-sm font-semibold ${isActive ? "text-white" : "text-gray-600"}`}>{label}</Text>
                ) : null}
              </Pressable>
            );
          })}
        </View>
        <View className="flex-shrink" style={{ width: 320 }}>
          <SearchField
            isBar
            inset={0.05}
            value={query}
            onChangeText={setQuery}
            onSubmit={() => {}}
            onClear={() => setQuery("")}
            placeholder="Search messages..."
          />
        </View>
      </View>

      <View
        className="flex-1 flex-row gap-8 pt-3"
        style={{ paddingHorizontal: SIDE, paddingBottom: insets.bottom + PANE_BOTTOM }}
      >
        {isEmpty ? (
          <View className="flex-1 items-center justify-center">
            {words ? (
              <EmptyState
                icon={Search}
                title="No results found"
                description={`We couldn't find any messages matching "${query.trim()}".`}
                buttonText="Clear search"
                buttonIcon={X}
                onButtonPress={() => setQuery("")}
              />
            ) : (
              <EmptyState
                icon={MessageSquare}
                title={tab === "all" ? "No messages yet" : "No messages here"}
                description={
                  tab === "all"
                    ? "Your inbox is empty. When you receive or send messages, they will appear here."
                    : "You don't have any messages in this category."
                }
                buttonText="Refresh inbox"
                buttonIcon={RotateCcw}
                onButtonPress={() => void onRefresh()}
              />
            )}
          </View>
        ) : (
          <>
            <ScrollView
              style={{ flexGrow: 0, width: Math.min(380, width * 0.4) }}
              showsVerticalScrollIndicator={false}
              refreshControl={<PullToRefresh onRefresh={onRefresh} />}
            >
              {isLoading ? (
                <MessageItemShimmer itemCount={5} />
              ) : (
                <MotiView
                  key={tab}
                  from={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ type: "timing", duration: 250 }}
                >
                  {found.length > 0 ? <MessageList chats={found} openId={openId} onSelectChat={openChat} /> : null}
                  {notices}
                </MotiView>
              )}
            </ScrollView>
            <View className="flex-1 rounded-[44px] bg-white" style={{ boxShadow: "0 0 30px rgba(0,0,0,0.18)" }}>
              <View className="flex-1 items-center justify-center overflow-hidden rounded-[44px] p-8">
                <View
                  className="mb-6 h-20 w-20 items-center justify-center rounded-[30px] border border-gray-100 bg-gray-50"
                  style={{ boxShadow: "0 1px 2px rgba(0,0,0,0.05)" }}
                >
                  <MessageSquare size={40} color="#D1D5DB" />
                </View>
                <Text className="font-anton text-xl uppercase tracking-tight text-gray-800">Select a conversation</Text>
                <Text className="mt-2 max-w-[320px] text-center text-base font-medium text-gray-400">
                  Choose a contact from the list on the left to start messaging.
                </Text>
                <ChatLayer ref={layer} chats={chats} onLeave={onLeave} onShow={setOpenId} />
              </View>
            </View>
          </>
        )}
      </View>
    </View>
  );
}
