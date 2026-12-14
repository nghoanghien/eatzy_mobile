import React from "react";
import { Text } from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { BellRing, Glass, MotiView, Pressable } from "@repo/ui";
import { useUnreadMessageCount } from "@repo/app-ui/chat";

/** The messages, at the bottom left of Home on a tablet. */
export function HomeBell() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const unreadCount = useUnreadMessageCount();
  return (
    <MotiView
      from={{ opacity: 0, scale: 0.8 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ type: "spring", damping: 16, stiffness: 160, delay: 300 }}
      className="absolute left-7 z-40"
      style={{ bottom: insets.bottom + 28 }}
    >
      <Pressable onPress={() => router.push("/messages")} accessibilityLabel="Messages" className="active:scale-95">
        <Glass className="h-16 w-16 items-center justify-center rounded-[24px] border border-white/20 bg-white/10 backdrop-blur-md">
          <BellRing size={28} strokeWidth={2.2} color="#fff" />
        </Glass>
        {unreadCount > 0 ? (
          <MotiView
            key={unreadCount}
            from={{ scale: 0.6, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            pointerEvents="none"
            className="absolute -right-1.5 -top-1.5 h-6 min-w-[24px] items-center justify-center rounded-full border border-white bg-primary px-1.5"
          >
            <Text className="text-xs font-black leading-[15px] text-black">{unreadCount}</Text>
          </MotiView>
        ) : null}
      </Pressable>
    </MotiView>
  );
}
