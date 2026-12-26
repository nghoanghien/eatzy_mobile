import React, { useSyncExternalStore } from "react";
import { Text, View } from "react-native";
import { onlineManager } from "@tanstack/react-query";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const subscribe = (listener: () => void) => onlineManager.subscribe(listener);
const snapshot = () => onlineManager.isOnline();

export function RestaurantConnectivityBanner() {
  const online = useSyncExternalStore(subscribe, snapshot, snapshot);
  const insets = useSafeAreaInsets();
  if (online) return null;
  return (
    <View
      accessibilityRole="alert"
      style={{
        backgroundColor: "#fef3c7",
        paddingHorizontal: 16,
        paddingTop: insets.top + 8,
        paddingBottom: 8,
      }}
    >
      <Text style={{ color: "#78350f", fontWeight: "600" }}>
        Đang ngoại tuyến. Dữ liệu đã tải có thể cũ. Thao tác ghi không được xếp
        hàng để tự gửi lại khi có mạng.
      </Text>
    </View>
  );
}
