import React from "react";
import { View, Text } from "react-native";
import { KpiMetric } from "../hooks/useSuperAdminDashboard";

export const KpiMetricsGrid: React.FC<{ kpis: KpiMetric[] }> = ({ kpis }) => {
  return (
    <View className="px-4 my-2 flex-row flex-wrap gap-2.5">
      {kpis.map((kpi) => (
        <View
          key={kpi.id}
          className="w-[48%] bg-dark-card border border-dark-border p-4 rounded-3xl gap-2 shadow-lg"
        >
          <View className="flex-row justify-between items-center">
            <Text className="text-xl">{kpi.icon}</Text>
            <View className="bg-lime-500/10 border border-lime-500/30 px-2 py-0.5 rounded-full">
              <Text className="text-lime-400 text-[10px] font-black">{kpi.trend}</Text>
            </View>
          </View>
          <View>
            <Text className="text-gray-400 text-xs font-medium">{kpi.title}</Text>
            <Text className="text-white font-black text-lg mt-0.5" numberOfLines={1}>
              {kpi.value}
            </Text>
          </View>
        </View>
      ))}
    </View>
  );
};

export const RevenueAnalyticsCard: React.FC<{
  weeklyRevenue: { day: string; amount: number; formatted: string }[];
}> = ({ weeklyRevenue }) => {
  const maxAmount = Math.max(...weeklyRevenue.map((d) => d.amount));

  return (
    <View className="mx-4 my-2 p-5 bg-dark-card border border-dark-border rounded-3xl gap-4 shadow-xl">
      <View className="flex-row justify-between items-center">
        <View>
          <Text className="text-gray-400 text-xs font-semibold uppercase tracking-wider">
            Hiệu Suất Tuần
          </Text>
          <Text className="text-white font-extrabold text-base mt-0.5">Biểu Đồ Doanh Thu</Text>
        </View>
        <View className="bg-lime-500/10 border border-lime-500/30 px-2.5 py-1 rounded-full">
          <Text className="text-lime-400 text-xs font-bold">+14.8% tuần qua</Text>
        </View>
      </View>

      <View className="flex-row items-end justify-between h-32 pt-2 px-1">
        {weeklyRevenue.map((item, idx) => {
          const heightPercent = Math.round((item.amount / maxAmount) * 100);
          return (
            <View key={idx} className="items-center gap-1.5 flex-1">
              <Text className="text-gray-400 text-[10px] font-semibold">{item.formatted}</Text>
              <View className="w-6 bg-dark-surface rounded-full h-20 justify-end overflow-hidden">
                <View
                  className="w-full bg-lime-500 rounded-full"
                  style={{ height: `${heightPercent}%` }}
                />
              </View>
              <Text className="text-gray-400 text-[10px] font-bold">{item.day}</Text>
            </View>
          );
        })}
      </View>
    </View>
  );
};
