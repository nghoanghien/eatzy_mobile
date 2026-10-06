import React from "react";
import { View, Text, TouchableOpacity } from "react-native";
import { cn, haptic } from "@repo/ui";
import { RestaurantTab } from "../hooks/useRestaurantOrders";

export interface OrderTabsProps {
  activeTab: RestaurantTab;
  onTabChange: (tab: RestaurantTab) => void;
  counts: Record<RestaurantTab, number>;
}

export const OrderTabs: React.FC<OrderTabsProps> = ({ activeTab, onTabChange, counts }) => {
  const tabs: { key: RestaurantTab; label: string }[] = [
    { key: "pending", label: "Chờ xác nhận" },
    { key: "in_progress", label: "Đang chế biến" },
    { key: "waiting_driver", label: "Chờ tài xế lấy" },
  ];

  return (
    <View className="flex-row px-4 py-2 gap-2">
      {tabs.map((tab) => {
        const isActive = activeTab === tab.key;
        const count = counts[tab.key];
        return (
          <TouchableOpacity
            key={tab.key}
            onPress={() => {
              if (activeTab !== tab.key) {
                haptic.selection();
              }
              onTabChange(tab.key);
            }}
            className={cn(
              "flex-1 py-2 px-1 rounded-full border border-dark-border items-center justify-center flex-row gap-1.5",
              isActive ? "bg-lime-500 border-lime-500" : "bg-dark-card"
            )}
          >
            <Text
              className={cn(
                "text-xs font-bold",
                isActive ? "text-black" : "text-gray-300"
              )}
              numberOfLines={1}
            >
              {tab.label}
            </Text>
            {count > 0 ? (
              <View
                className={cn(
                  "px-1.5 py-0.5 rounded-full",
                  isActive ? "bg-black" : "bg-lime-500/20"
                )}
              >
                <Text className="text-[10px] font-black text-lime-400">
                  {count}
                </Text>
              </View>
            ) : null}
          </TouchableOpacity>
        );
      })}
    </View>
  );
};

export default OrderTabs;

// Backwards-compatible re-exports for any callers importing from OrderTabs
export * from "./OrderCard";
export * from "./OrderDetailModal";
