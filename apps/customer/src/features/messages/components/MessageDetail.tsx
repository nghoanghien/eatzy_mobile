import React, { useEffect, useMemo, useRef, useState } from "react";
import { FlatList, Pressable, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AlertCircle, ArrowLeft, ImageWithFallback, Info, MessageSquare, MotiView, Send } from "@repo/ui";
import { EmptyState } from "@/components/ui/EmptyState";
import { pendingOpenOrder } from "@/features/orders/components/CurrentOrdersDrawer";
import { useUIStore } from "@/store/uiStore";
import type { ChatMessage, ChatSession } from "../data/mockMessages";
import { useChatSession } from "../hooks/useChatSession";
import { StickyOrderHeaderCard } from "./StickyOrderHeaderCard";

interface MessageDetailProps {
  chat: ChatSession;
  onBack: () => void;
}

type LocalMessage = ChatMessage & { status?: "sending" | "sent" | "failed" };

const QUICK_REPLIES = ["Tôi đang ở cổng", "Anh chờ em 2 phút nhé", "Cảm ơn bạn!"];

function formatTime(ts: string) {
  const d = new Date(ts);
  return Number.isNaN(d.getTime()) ? ts : d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function TypingBubble() {
  return (
    <View className="flex-row items-center gap-2 mb-4 self-start bg-white/60 px-4 py-3 rounded-[24px] rounded-bl-[8px] border-2 border-white">
      <View className="flex-row gap-1">
        {[0, 1, 2].map((i) => (
          <MotiView
            key={i}
            from={{ translateY: 0 }}
            animate={{ translateY: -4 }}
            transition={{ type: "timing", duration: 350, delay: i * 150, loop: true, repeatReverse: true }}
            className="w-1.5 h-1.5 bg-gray-500 rounded-full"
          />
        ))}
      </View>
      <Text className="text-[11px] font-bold text-gray-500 tracking-tight uppercase">Typing</Text>
    </View>
  );
}

/** One conversation: pinned order card, bubbles (me right / partner left), typing indicator and composer. */
export default function MessageDetail({ chat, onBack }: MessageDetailProps) {
  const insets = useSafeAreaInsets();
  const setActiveChatOrderId = useUIStore((s) => s.setActiveChatOrderId);
  const setOrdersDrawerOpen = useUIStore((s) => s.setOrdersDrawerOpen);
  const listRef = useRef<FlatList<LocalMessage>>(null);
  const [input, setInput] = useState("");
  const isSystem = chat.type === "system";

  const { localMessages, isLoading, isError, stickyOrder, sendMessage, refetch, orderId, handleUserTyping, partnerIsTyping } =
    useChatSession({ chatId: chat.id, initialMessages: chat.messages, isDriverApp: false });

  // Tell the unread-count hooks which conversation is on screen
  useEffect(() => {
    if (orderId) setActiveChatOrderId(String(orderId));
    return () => setActiveChatOrderId(null);
  }, [orderId, setActiveChatOrderId]);

  // Newest message at the bottom
  useEffect(() => {
    if (localMessages.length > 0) setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 80);
  }, [localMessages.length, partnerIsTyping]);

  const messages = useMemo(() => localMessages as LocalMessage[], [localMessages]);

  const handleSend = () => {
    const text = input.trim();
    if (!text) return;
    sendMessage(text);
    setInput("");
  };

  const openOrder = () => {
    if (!orderId) return;
    pendingOpenOrder.id = orderId;
    setOrdersDrawerOpen(true);
  };

  return (
    <View className="flex-1 bg-[#F7F7F7]">
      {/* Header */}
      <View className="bg-[#F7F7F7]/95 px-3 pb-3 gap-3" style={{ paddingTop: insets.top + 8 }}>
        <View className="flex-row items-center gap-3">
          <Pressable onPress={onBack} className="w-10 h-10 rounded-full bg-white border border-gray-100 items-center justify-center active:scale-90">
            <ArrowLeft size={20} color="#374151" />
          </Pressable>
          <View className="w-10 h-10 rounded-full overflow-hidden bg-gray-100 border border-gray-100">
            <ImageWithFallback src={chat.partnerAvatar || ""} placeholderMode="avatar" className="w-full h-full" contentFit="cover" />
          </View>
          <View className="flex-1 min-w-0">
            <Text numberOfLines={1} className="font-anton font-bold text-lg text-[#1A1A1A] uppercase">{chat.partnerName}</Text>
            <Text className="text-[11px] font-medium text-gray-400">{isSystem ? "Official channel" : "Your delivery driver"}</Text>
          </View>
        </View>
        {stickyOrder ? <StickyOrderHeaderCard order={stickyOrder} onPress={openOrder} /> : null}
      </View>

      {/* Messages */}
      {isError ? (
        <View className="flex-1 items-center justify-center px-6">
          <EmptyState
            icon={AlertCircle}
            title="Couldn't load messages"
            description="Please check your connection and try again."
            buttonText="Retry"
            onButtonPress={refetch}
          />
        </View>
      ) : isLoading ? (
        <View className="flex-1 px-4 pt-6 gap-4">
          {[0.5, 0.7, 0.4].map((w, i) => (
            <View key={i} className={`h-12 rounded-[24px] bg-gray-200/70 ${i % 2 ? "self-end" : "self-start"}`} style={{ width: `${w * 100}%` }} />
          ))}
        </View>
      ) : messages.length === 0 ? (
        <View className="flex-1 items-center justify-center px-6">
          <EmptyState icon={MessageSquare} title="No messages yet" description="Say hello to start the conversation." />
        </View>
      ) : (
        <FlatList
          ref={listRef}
          data={messages}
          keyExtractor={(m) => m.id}
          contentContainerStyle={{ padding: 16, paddingBottom: 16, gap: 6 }}
          showsVerticalScrollIndicator={false}
          renderItem={({ item }) => (
            <View className={`max-w-[80%] ${item.isMe ? "self-end items-end" : "self-start items-start"}`}>
              <View
                className={`px-4 py-3 ${
                  item.isMe ? "bg-primary rounded-[24px] rounded-br-[8px]" : "bg-white rounded-[24px] rounded-bl-[8px] border border-gray-100"
                }`}
                style={{ opacity: item.status === "sending" ? 0.6 : 1 }}
              >
                <Text className={`text-[15px] leading-5 ${item.isMe ? "text-white font-medium" : "text-[#1A1A1A]"}`}>{item.text}</Text>
              </View>
              <Text className="text-[10px] text-gray-400 font-medium mt-1 px-1">
                {item.status === "sending" ? "Sending..." : item.status === "failed" ? "Failed to send" : formatTime(item.timestamp)}
              </Text>
            </View>
          )}
          ListFooterComponent={partnerIsTyping ? <TypingBubble /> : null}
        />
      )}

      {/* Composer */}
      <View className="px-3 pt-3 bg-[#F7F7F7]/90 rounded-t-[36px]" style={{ paddingBottom: insets.bottom + 8, boxShadow: "0 8px 40px rgba(0,0,0,0.1)" }}>
        {isSystem ? (
          <View className="flex-row items-center justify-center gap-3 p-4 bg-white/50 border-2 border-white rounded-[24px]">
            <Info size={20} color="#9CA3AF" />
            <Text className="text-[13px] font-bold uppercase tracking-tight text-gray-400">Official Eatzy Communication Channel</Text>
          </View>
        ) : (
          <>
            <View className="flex-row gap-2 mb-2">
              {QUICK_REPLIES.map((q) => (
                <Pressable key={q} onPress={() => sendMessage(q)} className="px-3 py-1.5 rounded-full bg-white border border-gray-100 active:scale-95">
                  <Text className="text-[11px] font-bold text-gray-600">{q}</Text>
                </Pressable>
              ))}
            </View>
            <View className="relative justify-center">
              <TextInput
                value={input}
                onChangeText={(t) => {
                  setInput(t);
                  handleUserTyping();
                }}
                multiline
                placeholder="Type a message..."
                placeholderTextColor="#9CA3AF"
                className="min-h-[48px] max-h-[120px] py-[13px] pl-4 pr-12 bg-white/70 border border-white rounded-[24px] text-[15px] text-[#1A1A1A]"
                style={{ boxShadow: "inset 0 0 18px rgba(0,0,0,0.08)" }}
              />
              <Pressable onPress={handleSend} disabled={!input.trim()} className="absolute right-4 bottom-3.5 active:scale-90" style={{ opacity: input.trim() ? 1 : 0.3 }}>
                <Send size={20} color="#111827" />
              </Pressable>
            </View>
          </>
        )}
      </View>
    </View>
  );
}
