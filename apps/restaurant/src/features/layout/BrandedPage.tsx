import React, { useMemo, type ReactNode } from "react";
import { Text, View } from "react-native";
import { SafeAreaInsetsContext, useSafeAreaInsets } from "react-native-safe-area-context";
import { Bell, Pressable } from "@repo/ui";
import { inbox } from "@/features/notifications/inboxStore";
import { useRestaurantInbox } from "@/features/notifications/useRestaurantInbox";

/** A page below the bar with the name of the app. For the page itself the screen starts under that bar. */
export function BrandedPage({ children }: { children: ReactNode }) {
  const insets = useSafeAreaInsets();
  const below = useMemo(() => ({ ...insets, top: 0 }), [insets]);
  return (
    <View className="flex-1 bg-[#F7F7F7]">
      <View className="border-b border-gray-200/60 bg-[#FDFDFD]" style={{ paddingTop: insets.top }}>
        <View className="h-[60px] flex-row items-center gap-3 px-4">
          <InboxButton />
          <Text className="font-anton text-2xl leading-[36px] tracking-tight text-gray-600">
            my.<Text className="text-gray-900">Eatzy</Text>
          </Text>
        </View>
      </View>
      <SafeAreaInsetsContext.Provider value={below}>
        <View className="flex-1 overflow-hidden">{children}</View>
      </SafeAreaInsetsContext.Provider>
    </View>
  );
}

function InboxButton() {
  const { unread } = useRestaurantInbox();
  return (
    <Pressable
      onPress={inbox.open}
      hitSlop={6}
      accessibilityRole="button"
      accessibilityLabel={unread > 0 ? `Notifications, ${unread} unread` : "Notifications"}
      className="h-10 w-10 items-center justify-center rounded-2xl border border-gray-200/70 bg-gray-50 active:scale-95"
    >
      <Bell size={20} color="#374151" />
      {unread > 0 ? (
        <View className="absolute -right-1.5 -top-1.5 h-5 min-w-[20px] items-center justify-center rounded-full border-2 border-white bg-red-500 px-1">
          <Text className="text-[10px] font-bold leading-[13px] text-white">{unread > 99 ? "99+" : unread}</Text>
        </View>
      ) : null}
    </Pressable>
  );
}
