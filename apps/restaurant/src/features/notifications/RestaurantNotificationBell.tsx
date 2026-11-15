import React from "react";
import { Pressable, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { Bell } from "@repo/ui";
import { useRestaurantInbox } from "./useRestaurantInbox";

export function RestaurantNotificationBell() {
  const inbox = useRestaurantInbox();
  const router = useRouter();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={
        inbox.available
          ? `Thông báo, ${inbox.unread} chưa đọc trong dữ liệu đã tải`
          : "Thông báo chưa khả dụng"
      }
      onPress={() => router.push("/notifications")}
      className="p-3 rounded-2xl bg-white mr-3"
    >
      <Bell size={23} color="#111827" />
      {inbox.unread > 0 && (
        <View
          style={{
            position: "absolute",
            top: -4,
            right: -4,
            minWidth: 26,
            paddingHorizontal: 5,
            alignItems: "center",
            borderRadius: 99,
            backgroundColor: "#DC2626",
          }}
        >
          <Text numberOfLines={1} className="text-white text-xs font-bold">
            {inbox.unread}
            {inbox.hasNextPage ? "+" : ""}
          </Text>
        </View>
      )}
    </Pressable>
  );
}
