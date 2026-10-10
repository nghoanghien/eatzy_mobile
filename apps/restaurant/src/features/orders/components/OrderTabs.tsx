import React from "react";
import { View, Text, TouchableOpacity } from "react-native";
import { cn, haptic } from "@repo/ui";
import { RestaurantTab, OrderCounts } from "../types/order.types";

export interface OrderTabsProps {
  activeTab: RestaurantTab;
  onTabChange: (tab: RestaurantTab) => void;
  counts: OrderCounts;
}

export const OrderTabs: React.FC<OrderTabsProps> = ({
  activeTab,
  onTabChange,
  counts,
}) => {
  const pendingCount = counts.pending ?? 0;
  const inProgressCount = counts.in_progress ?? 0;
  const waitingCount = counts.waiting_driver ?? 0;

  return (
    <View className="px-3 pb-2 pt-2">
      <View
        style={{
          shadowColor: "#000",
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: 0.05,
          shadowRadius: 8,
          elevation: 2,
        }}
        className="flex-row bg-[#F8FAFC] rounded-3xl p-1 border-2 border-white"
      >
        {/* Pending Tab */}
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={() => {
            if (activeTab !== "pending") {
              haptic.selection();
              onTabChange("pending");
            }
          }}
          style={
            activeTab === "pending"
              ? {
                  backgroundColor: "#1A1A1A",
                  shadowColor: "#000",
                  shadowOffset: { width: 0, height: 2 },
                  shadowOpacity: 0.15,
                  shadowRadius: 4,
                  elevation: 2,
                }
              : { backgroundColor: "transparent" }
          }
          className="flex-1 py-2.5 rounded-2xl flex-row items-center justify-center gap-1.5"
        >
          <Text
            className={cn(
              "text-xs",
              activeTab === "pending" ? "text-white font-bold" : "text-gray-400 font-medium"
            )}
          >
            Pending
          </Text>
          <View
            style={{
              backgroundColor: activeTab === "pending" ? "#FACC15" : "#F3F4F6",
            }}
            className="px-1.5 py-0.5 rounded-lg items-center justify-center"
          >
            <Text
              className={cn(
                "text-[10px] font-black leading-none",
                activeTab === "pending" ? "text-black" : "text-gray-500"
              )}
            >
              {pendingCount}
            </Text>
          </View>
        </TouchableOpacity>

        {/* In Progress Tab */}
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={() => {
            if (activeTab !== "in_progress") {
              haptic.selection();
              onTabChange("in_progress");
            }
          }}
          style={
            activeTab === "in_progress"
              ? {
                  backgroundColor: "#1A1A1A",
                  shadowColor: "#000",
                  shadowOffset: { width: 0, height: 2 },
                  shadowOpacity: 0.15,
                  shadowRadius: 4,
                  elevation: 2,
                }
              : { backgroundColor: "transparent" }
          }
          className="flex-1 py-2.5 rounded-2xl flex-row items-center justify-center gap-1.5"
        >
          <Text
            className={cn(
              "text-xs",
              activeTab === "in_progress" ? "text-white font-bold" : "text-gray-400 font-medium"
            )}
          >
            In Progress
          </Text>
          <View
            style={{
              backgroundColor: activeTab === "in_progress" ? "#3B82F6" : "#F3F4F6",
            }}
            className="px-1.5 py-0.5 rounded-lg items-center justify-center"
          >
            <Text
              className={cn(
                "text-[10px] font-black leading-none",
                activeTab === "in_progress" ? "text-white" : "text-gray-500"
              )}
            >
              {inProgressCount}
            </Text>
          </View>
        </TouchableOpacity>

        {/* Waiting Tab */}
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={() => {
            if (activeTab !== "waiting_driver") {
              haptic.selection();
              onTabChange("waiting_driver");
            }
          }}
          style={
            activeTab === "waiting_driver"
              ? {
                  backgroundColor: "#1A1A1A",
                  shadowColor: "#000",
                  shadowOffset: { width: 0, height: 2 },
                  shadowOpacity: 0.15,
                  shadowRadius: 4,
                  elevation: 2,
                }
              : { backgroundColor: "transparent" }
          }
          className="flex-1 py-2.5 rounded-2xl flex-row items-center justify-center gap-1.5"
        >
          <Text
            className={cn(
              "text-xs",
              activeTab === "waiting_driver" ? "text-white font-bold" : "text-gray-400 font-medium"
            )}
          >
            Waiting
          </Text>
          <View
            style={{
              backgroundColor: activeTab === "waiting_driver" ? "#84CC16" : "#F3F4F6",
            }}
            className="px-1.5 py-0.5 rounded-lg items-center justify-center"
          >
            <Text
              className={cn(
                "text-[10px] font-black leading-none",
                activeTab === "waiting_driver" ? "text-white" : "text-gray-500"
              )}
            >
              {waitingCount}
            </Text>
          </View>
        </TouchableOpacity>
      </View>
    </View>
  );
};

export default OrderTabs;
