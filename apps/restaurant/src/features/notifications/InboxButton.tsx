import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { Bell, Pressable } from "@repo/ui";
import { inbox } from "./inboxStore";
import { useRestaurantInbox } from "./useRestaurantInbox";

/** Opens the notifications, and counts the new ones. */
export function InboxButton() {
  const { unread } = useRestaurantInbox();
  return (
    <Pressable
      onPress={inbox.open}
      hitSlop={6}
      accessibilityRole="button"
      accessibilityLabel={unread > 0 ? `Notifications, ${unread} unread` : "Notifications"}
      className="h-10 w-10 items-center justify-center rounded-2xl border-2 border-gray-200 bg-[#EAECEF] active:scale-95"
      style={styles.button}
    >
      <Bell size={20} color="#9CA3AF" strokeWidth={2.8} />
      {unread > 0 ? (
        <View className="absolute -right-2 -top-2 h-5 min-w-[20px] items-center justify-center rounded-full border-2 border-white bg-red-500 px-0.5">
          <Text className="text-[10px] font-bold leading-[13px] text-white">{unread > 99 ? "99+" : unread}</Text>
        </View>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  // Like the buttons in the headers of the other pages
  button: { boxShadow: "0 4px 6px -1px rgba(0,0,0,0.1), 0 2px 4px -2px rgba(0,0,0,0.1)" },
});
