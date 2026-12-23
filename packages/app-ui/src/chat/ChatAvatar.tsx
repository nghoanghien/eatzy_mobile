import React from "react";
import { View } from "react-native";
import { personPhoto } from "@repo/lib";
import { BellRing, ImageWithFallback } from "@repo/ui";
import type { ChatSession } from "./types";

/** The face at the other end. Eatzy itself has none, but its bell. Fills what it is in. */
export function ChatAvatar({ chat, className }: { chat: ChatSession; className: string }) {
  if (chat.type === "system")
    return (
      <View className={`h-full w-full items-center justify-center bg-[#1A1A1A] ${className}`}>
        <BellRing size={20} color="#A3E635" strokeWidth={2.4} />
      </View>
    );
  return (
    <ImageWithFallback
      src={personPhoto(chat.partnerAvatar, chat.partnerName)}
      placeholderMode="avatar"
      containerClassName={`h-full w-full overflow-hidden ${className}`}
      className="h-full w-full"
      contentFit="cover"
    />
  );
}
