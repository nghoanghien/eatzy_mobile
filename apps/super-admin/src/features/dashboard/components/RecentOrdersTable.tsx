import React from "react";
import { View, Text, TouchableOpacity } from "react-native";
import { StatusBadge } from "@repo/ui";

export const RecentOrdersTable: React.FC<{
  orders: {
    id: string;
    customer: string;
    restaurant: string;
    total: number;
    status: string;
    time: string;
  }[];
  formatVnd: (val: number) => string;
}> = ({ orders, formatVnd }) => {
  return (
    <View className="mx-4 my-2 p-4 bg-dark-card border border-dark-border rounded-3xl gap-3 shadow-xl">
      <View className="flex-row justify-between items-center pb-2 border-b border-dark-border/60">
        <Text className="text-white font-extrabold text-base tracking-tight">
          Đơn Hàng Toàn Hệ Thống
        </Text>
        <TouchableOpacity>
          <Text className="text-lime-400 text-xs font-semibold">Chi tiết</Text>
        </TouchableOpacity>
      </View>

      <View className="gap-2.5">
        {orders.map((ord) => (
          <View
            key={ord.id}
            className="p-3 bg-dark-surface rounded-2xl border border-dark-border/50 flex-row justify-between items-center"
          >
            <View className="flex-1 mr-2 gap-0.5">
              <View className="flex-row items-center gap-2">
                <Text className="text-white font-bold text-xs">#{ord.id}</Text>
                <Text className="text-gray-500 text-[11px]">• {ord.time}</Text>
              </View>
              <Text className="text-gray-300 text-xs font-medium" numberOfLines={1}>
                {ord.restaurant}
              </Text>
              <Text className="text-gray-400 text-[11px]" numberOfLines={1}>
                Khách: {ord.customer}
              </Text>
            </View>

            <View className="items-end gap-1.5">
              <Text className="text-lime-400 font-extrabold text-xs">
                {formatVnd(ord.total)}
              </Text>
              <StatusBadge status={ord.status} />
            </View>
          </View>
        ))}
      </View>
    </View>
  );
};

export const TopRestaurantsList: React.FC<{
  restaurants: {
    id: number;
    name: string;
    ordersCount: number;
    revenue: number;
    rating: number;
  }[];
  formatVnd: (val: number) => string;
}> = ({ restaurants, formatVnd }) => {
  return (
    <View className="mx-4 my-2 p-4 bg-dark-card border border-dark-border rounded-3xl gap-3 shadow-xl">
      <Text className="text-white font-extrabold text-base tracking-tight">
        Top Đối Tác Doanh Thu Cao Nhất
      </Text>

      <View className="gap-2.5">
        {restaurants.map((rest, index) => (
          <View
            key={rest.id}
            className="p-3 bg-dark-surface rounded-2xl border border-dark-border/40 flex-row items-center justify-between"
          >
            <View className="flex-row items-center gap-3 flex-1 mr-2">
              <View className="w-7 h-7 rounded-full bg-lime-500/20 border border-lime-500/40 items-center justify-center">
                <Text className="text-lime-400 font-black text-xs">#{index + 1}</Text>
              </View>
              <View className="flex-1">
                <Text className="text-white font-bold text-xs" numberOfLines={1}>
                  {rest.name}
                </Text>
                <Text className="text-gray-400 text-[11px]">
                  {rest.ordersCount} đơn • ★ {rest.rating}
                </Text>
              </View>
            </View>

            <Text className="text-lime-400 font-extrabold text-xs">
              {formatVnd(rest.revenue)}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
};
