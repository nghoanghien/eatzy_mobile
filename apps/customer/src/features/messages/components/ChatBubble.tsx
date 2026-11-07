import React, { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { AnimatePresence, LoadingSpinner, MotiView } from "@repo/ui";
import type { ChatMessage } from "../data/mockMessages";

export type LocalMessage = ChatMessage & { status?: "sending" | "sent" | "failed" };

const TAIL = 8;
const ROUND = 24;

const timeOf = (iso: string) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
};

interface ChatBubbleProps {
  message: LocalMessage;
  /** The message above / below was sent by the same person within a minute. */
  joinsPrev: boolean;
  joinsNext: boolean;
  /** Seconds to wait before popping in; `null` shows the bubble at once. */
  delay: number | null;
}

/** One message. Tapping it shows when it was sent. */
function ChatBubbleComponent({ message, joinsPrev, joinsNext, delay }: ChatBubbleProps) {
  const [showTime, setShowTime] = useState(false);
  const { isMe, status } = message;

  // The corners on the sender's side tighten where two bubbles meet
  const top = joinsPrev ? TAIL : ROUND;
  const bottom = !joinsPrev || joinsNext ? TAIL : ROUND;
  const corners = isMe
    ? { borderTopRightRadius: top, borderBottomRightRadius: bottom }
    : { borderTopLeftRadius: top, borderBottomLeftRadius: bottom };

  return (
    <View className={`flex-row items-end gap-3 ${isMe ? "justify-end" : "justify-start"}`}>
      <AnimatePresence>
        {isMe && status === "sending" && (
          <MotiView
            key="sending"
            from={{ opacity: 0, translateX: 10 }}
            animate={{ opacity: 1, translateX: 0 }}
            exit={{ opacity: 0, translateX: 10 }}
            transition={{ type: "timing", duration: 200 }}
            className="flex-row items-center gap-2 mb-1.5"
          >
            <LoadingSpinner size={16} />
            <Text className="text-[14px] tracking-tight font-semibold text-gray-400">Sending...</Text>
          </MotiView>
        )}
      </AnimatePresence>
      {status === "failed" && <Text className="text-[12px] font-semibold text-red-500 mb-2">Failed to send</Text>}

      <MotiView
        from={delay === null ? undefined : { opacity: 0, scale: 0.3, translateY: 10 }}
        animate={{ opacity: 1, scale: 1, translateY: 0 }}
        transition={{ type: "spring", stiffness: 250, damping: 25, mass: 1, delay: (delay ?? 0) * 1000 }}
        style={[
          styles.bubble,
          isMe ? styles.mine : styles.theirs,
          corners,
          { transformOrigin: isMe ? "bottom right" : "bottom left" },
        ]}
      >
        <Pressable onPress={() => setShowTime((v) => !v)} className={isMe ? "px-3 py-2" : "px-2.5 py-1.5"}>
          <Text className={`text-[15px] leading-[21px] tracking-tight ${isMe ? "text-white" : "text-gray-800"}`}>
            {message.text}
          </Text>
          {showTime && (
            <MotiView
              from={{ opacity: 0, translateY: 5 }}
              animate={{ opacity: 0.6, translateY: 0 }}
              transition={{ type: "timing", duration: 200 }}
              className="mt-1 items-end"
            >
              <Text className={`text-[9px] font-bold ${isMe ? "text-white/80" : "text-gray-400"}`}>
                {timeOf(message.timestamp)}
              </Text>
            </MotiView>
          )}
        </Pressable>
      </MotiView>
    </View>
  );
}

export const ChatBubble = React.memo(ChatBubbleComponent);

const styles = StyleSheet.create({
  bubble: { maxWidth: "76%", borderRadius: ROUND },
  // Solid versions of the web's see-through colours: live blur is too heavy for a scrolling list on Android
  mine: { backgroundColor: "#A6D883", boxShadow: "0 0 24px rgba(0,0,0,0.14)" },
  theirs: { backgroundColor: "#FBFCFC", borderWidth: 2, borderColor: "#fff", boxShadow: "0 0 20px rgba(0,0,0,0.12)" },
});
