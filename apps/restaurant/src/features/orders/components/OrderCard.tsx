import React from "react";
import { View, Text, Pressable } from "react-native";
import {
  haptic,
  User,
  MapPin,
  Package,
} from "@repo/ui";
import { RestaurantOrder } from "../types/order.types";

export interface OrderCardProps {
  order: RestaurantOrder;
  onSelect: () => void;
  formatVnd: (val: number) => string;
}

const cleanAddress = (addr?: string) => {
  if (!addr) return "";
  return addr
    .replace(/,\s*\d{5}\s*(?=,|$)/g, "") // Remove zip code with preceding comma
    .replace(/\b\d{5}\b\s*,?\s*/g, "")    // Remove standalone zip code
    .replace(/,\s*,/g, ",")              // Fix double commas
    .trim()
    .replace(/^,|,$/g, "");              // Trim leading/trailing commas
};

export const OrderCard: React.FC<OrderCardProps> = React.memo(
  ({ order, onSelect, formatVnd }) => {
    const totalItems = order.items.reduce((sum, item) => sum + item.quantity, 0);
    const itemNames = order.items.map((it) => it.name).join(", ");
    const hasDriver = Boolean(order.driver?.name);

    return (
      <Pressable
        onPress={() => {
          haptic.selection();
          onSelect();
        }}
        style={({ pressed }) => [
          {
            transform: [{ scale: pressed ? 0.98 : 1 }],
          },
        ]}
        className="relative w-full px-3 mb-3.5"
      >
        <View
          style={{
            shadowColor: "#000",
            shadowOffset: { width: 0, height: 4 },
            shadowOpacity: 0.08,
            shadowRadius: 18,
            elevation: 3,
          }}
          className="relative flex flex-col p-4 overflow-hidden rounded-[36px] bg-white border border-gray-100/80"
        >
          {/* Header: Customer Info */}
          <View className="flex-row items-center justify-between mb-2">
            <View className="flex-row items-center gap-2 min-w-0 flex-1 mr-2">
              <View className="w-10 h-10 rounded-2xl bg-gray-100 items-center justify-center flex-shrink-0">
                <User size={20} color="#6B7280" />
              </View>
              <View className="min-w-0 flex-1">
                <Text className="text-[8px] font-black uppercase tracking-[0.2em] text-gray-400 leading-none mb-1">
                  Customer
                </Text>
                <Text
                  className="font-extrabold text-[#1A1A1A] text-sm truncate leading-tight tracking-tight"
                  numberOfLines={1}
                >
                  {order.customer?.name || "Guest User"}
                </Text>
              </View>
            </View>

            <View className="items-end flex-shrink-0 self-start mt-0.5">
              <Text className="text-[10px] font-bold text-gray-400 uppercase tracking-tighter">
                #{order.code}
              </Text>
              <Text className="text-[8px] text-gray-300 mt-0.5">
                {order.timeOnly || order.createdAt}
              </Text>
            </View>
          </View>

          {/* Middle: Delivery Point */}
          <View className="flex-row items-center gap-2 px-0 mb-3">
            <View className="w-6 h-6 rounded-full bg-lime-50 items-center justify-center flex-shrink-0">
              <MapPin size={12} color="#84CC16" />
            </View>
            <Text
              className="text-[12px] font-bold text-gray-600 line-clamp-1 opacity-60 flex-1"
              numberOfLines={1}
            >
              {cleanAddress(order.deliveryLocation?.address)}
            </Text>
          </View>

          {/* Footer: Items Summary & Total */}
          <View className="flex-row items-end justify-between pt-1 border-t border-gray-100">
            <View className="min-w-0 max-w-[62%]">
              <View className="flex-row items-center gap-2 mb-1.5">
                <Text className="text-[8px] font-black uppercase tracking-[0.2em] text-gray-400 leading-none opacity-50">
                  Items
                </Text>
                <View className="bg-gray-400 px-1.5 py-0.5 rounded-md">
                  <Text className="text-[8px] font-black text-white tracking-tight leading-none">
                    {totalItems} items
                  </Text>
                </View>
              </View>
              <Text
                className="text-[10px] text-gray-400 font-medium italic opacity-60"
                numberOfLines={1}
              >
                {itemNames}
              </Text>
            </View>

            <View className="items-end">
              <Text className="text-[8px] font-black uppercase tracking-[0.2em] text-gray-400 leading-none mb-1 opacity-50">
                Total
              </Text>
              <Text className="text-xl font-anton font-semibold text-primary leading-none tracking-tight">
                {formatVnd(order.total)}
              </Text>
            </View>
          </View>
        </View>

        {/* Driver Assigned Ribbon */}
        {hasDriver && (
          <View className="absolute top-10 right-1 z-20 pointer-events-none">
            <View className="flex-row items-center gap-1 bg-blue-500 pl-3 pr-4 py-1.5 rounded-l-2xl shadow-lg border-y border-r border-white/20">
              <Package size={12} color="#FFFFFF" strokeWidth={3} />
              <Text className="text-[10px] font-black font-anton uppercase tracking-widest text-white pt-0.5">
                ASSIGNED
              </Text>
            </View>
            <View
              style={{
                width: 0,
                height: 0,
                borderTopWidth: 8,
                borderTopColor: "#1D4ED8",
                borderRightWidth: 8,
                borderRightColor: "transparent",
              }}
              className="absolute right-0 -bottom-2 opacity-60"
            />
          </View>
        )}
      </Pressable>
    );
  }
);

OrderCard.displayName = "OrderCard";
export default OrderCard;
