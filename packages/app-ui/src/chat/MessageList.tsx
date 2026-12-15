import React, { memo } from "react";
import { Text, View } from "react-native";
import { personPhoto } from "@repo/lib";
import { BadgeCheck, CheckCircle2, ImageWithFallback, MessageSquare, Pressable } from "@repo/ui";
import { EmptyState } from "../ui/EmptyState";
import type { ChatSession } from "./types";

interface MessageListProps {
  chats: ChatSession[];
  onSelectChat: (id: string) => void;
  /** The chat that is open next to the list. */
  openId?: string | null;
}

/** Conversation rows: avatar, name, last message preview, time and unread badge. */
export const MessageList = memo(function MessageList({ chats, onSelectChat, openId }: MessageListProps) {
  return (
    <View className="px-1.5 gap-1">
      {chats.map((chat, idx) => {
        const isLast = idx === chats.length - 1;
        const hasLine = !openId || (chat.id !== openId && chats[idx + 1]?.id !== openId);
        return (
          <View key={chat.id}>
            <Pressable
              onPress={() => onSelectChat(chat.id)}
              className={`flex-row items-center gap-3 px-3 py-1 rounded-[34px] active:scale-[0.98] active:bg-gray-200/80 ${chat.id === openId ? "bg-gray-200/80" : ""}`}
            >
              <View className="w-12 h-12 rounded-full overflow-hidden bg-gray-100 border border-gray-100 my-3">
                <ImageWithFallback
                  src={personPhoto(chat.partnerAvatar, chat.partnerName)}
                  placeholderMode="avatar"
                  className="w-full h-full"
                  contentFit="cover"
                />
              </View>

              <View className="flex-1 min-w-0 py-4">
                <View className="flex-row items-center justify-between">
                  <View className="flex-row items-center gap-1 flex-1 min-w-0">
                    <Text numberOfLines={1} className="text-base font-bold text-[#1A1A1A] tracking-tight flex-shrink">
                      {chat.partnerName}
                    </Text>
                    {chat.isVerified && <BadgeCheck size={20} color="#fff" fill="#3B82F6" />}
                  </View>
                  <Text className="text-xs text-gray-400 ml-2">{chat.lastMessageTime}</Text>
                </View>
                <View className="flex-row items-center justify-between gap-2">
                  <Text
                    numberOfLines={1}
                    className={`flex-1 text-sm ${chat.unreadCount > 0 ? "text-black font-semibold" : "text-gray-500"}`}
                  >
                    {chat.lastMessage}
                  </Text>
                  {chat.unreadCount > 0 && (
                    <View className="min-w-[18px] h-[18px] px-1 rounded-full bg-primary/60 items-center justify-center">
                      <Text className="text-white text-[10px] font-black">{chat.unreadCount}</Text>
                    </View>
                  )}
                </View>
              </View>
            </Pressable>
            {!isLast && <View className={`mx-4 h-[1.5px] ${hasLine ? "bg-gray-200/80" : ""}`} />}
          </View>
        );
      })}

      {chats.length >= 4 && (
        <View className="py-12 flex-row items-center justify-center gap-4 opacity-30 mt-4 pb-20">
          <View className="h-px bg-gray-400 w-16" />
          <View className="items-center gap-1.5">
            <CheckCircle2 size={14} color="#9CA3AF" />
            <Text className="text-[12px] font-bold text-gray-400 uppercase font-anton tracking-wider">End of list</Text>
          </View>
          <View className="h-px bg-gray-400 w-16" />
        </View>
      )}

      {chats.length === 0 && (
        <EmptyState
          icon={MessageSquare}
          title="No messages found"
          description="Try searching with different keywords"
          className="py-12"
        />
      )}
    </View>
  );
});
