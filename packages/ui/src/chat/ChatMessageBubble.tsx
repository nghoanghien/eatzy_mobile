import React from "react";
import { View, Text, TouchableOpacity, ActivityIndicator } from "react-native";
import { cn } from "../tailwind";

export interface ChatMessageItemData {
  id: string;
  orderId: number;
  senderId?: number;
  senderName?: string;
  senderType?: "DRIVER" | "CUSTOMER";
  message: string;
  timestamp?: string;
  status?: "pending" | "sent" | "error";
}

export interface ChatMessageBubbleProps {
  item: ChatMessageItemData;
  isOwn: boolean;
  onRetry?: (messageId: string) => void;
}

export const ChatMessageBubble: React.FC<ChatMessageBubbleProps> = React.memo(
  ({ item, isOwn, onRetry }) => {
    const formattedTime = React.useMemo(() => {
      if (!item.timestamp) return "";
      try {
        const d = new Date(item.timestamp);
        if (isNaN(d.getTime())) return item.timestamp;
        const hours = String(d.getHours()).padStart(2, "0");
        const minutes = String(d.getMinutes()).padStart(2, "0");
        return `${hours}:${minutes}`;
      } catch {
        return item.timestamp;
      }
    }, [item.timestamp]);

    return (
      <View
        className={cn(
          "w-full my-1.5 flex-row px-4",
          isOwn ? "justify-end" : "justify-start"
        )}
      >
        <View
          className={cn(
            "max-w-[80%] rounded-3xl px-4 py-2.5 shadow-sm",
            isOwn
              ? "bg-lime-500 rounded-br-xs"
              : "bg-dark-card border border-dark-border/80 rounded-bl-xs"
          )}
        >
          {/* Sender label for partner in group/driver context */}
          {!isOwn && item.senderName ? (
            <Text className="text-gray-400 font-bold text-[10px] mb-0.5">
              {item.senderName}
            </Text>
          ) : null}

          {/* Message Content */}
          <Text
            className={cn(
              "text-sm font-medium leading-5",
              isOwn ? "text-black" : "text-white"
            )}
          >
            {item.message}
          </Text>

          {/* Bottom row: timestamp & status */}
          <View
            className={cn(
              "flex-row items-center gap-1.5 mt-1",
              isOwn ? "justify-end" : "justify-start"
            )}
          >
            {formattedTime ? (
              <Text
                className={cn(
                  "text-[10px]",
                  isOwn ? "text-black/70 font-semibold" : "text-gray-400"
                )}
              >
                {formattedTime}
              </Text>
            ) : null}

            {isOwn && item.status === "pending" && (
              <ActivityIndicator size={10} color="#000000" />
            )}

            {isOwn && item.status === "sent" && (
              <Text className="text-black/80 font-black text-[10px]">✓</Text>
            )}

            {isOwn && item.status === "error" && (
              <TouchableOpacity
                activeOpacity={0.7}
                onPress={() => onRetry?.(item.id)}
                className="flex-row items-center bg-red-600 px-1.5 py-0.5 rounded-full ml-1"
              >
                <Text className="text-white text-[9px] font-bold">Try again ↻</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      </View>
    );
  }
);

ChatMessageBubble.displayName = "ChatMessageBubble";

export default ChatMessageBubble;
