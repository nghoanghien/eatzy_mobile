import React, { useState } from "react";
import { ScrollView, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import type { AdminDashboardStats } from "@repo/api";
import { BadgeDollarSign, ShoppingBag, TrendingDown, TrendingUp, Users, type LucideIcon } from "@repo/ui";
import { shortVnd, thousands } from "@/shared/format";

const GAP = 12;
const SIDE = 16;
/** Of the next card that can be seen, so that it is clear there is one. */
const PEEK = 36;

interface Metric {
  label: string;
  value: string;
  note: string;
  trend: number | null;
  icon: LucideIcon;
  colors: [string, string];
  shadow: string;
}

const metricsOf = (stats: AdminDashboardStats): Metric[] => [
  {
    label: "GMV đơn đã quyết toán",
    value: shortVnd(stats.totalRevenue),
    note: "Toàn thời gian · % so với hôm qua",
    trend: stats.revenueGrowth,
    icon: BadgeDollarSign,
    colors: ["#6B73FF", "#000DFF"],
    shadow: "0 10px 20px -5px rgba(0,13,255,0.3)",
  },
  {
    label: "Tổng đơn hàng",
    value: thousands(stats.totalOrders),
    note: `${thousands(stats.todayOrders)} đơn hôm nay · % so với hôm qua`,
    trend: stats.orderGrowth,
    icon: ShoppingBag,
    colors: ["#F97316", "#C2410C"],
    shadow: "0 10px 20px -5px rgba(234,88,12,0.3)",
  },
  {
    label: "Khách hàng",
    value: thousands(stats.totalCustomers),
    note: "Khách đã tạo đơn, toàn thời gian",
    trend: stats.userGrowth,
    icon: Users,
    colors: ["#8B5CF6", "#5B21B6"],
    shadow: "0 10px 20px -5px rgba(109,40,217,0.3)",
  },
];

/** The three big numbers. The web stacks them, with only the first in full; here each is a swipe away. */
export function MetricCarousel({ stats }: { stats: AdminDashboardStats }) {
  const width = useWindowDimensions().width - SIDE - GAP - PEEK;
  const [shown, setShown] = useState(0);
  const metrics = metricsOf(stats);

  return (
    <View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        snapToInterval={width + GAP}
        decelerationRate="fast"
        scrollEventThrottle={32}
        onScroll={(e) => setShown(Math.round(e.nativeEvent.contentOffset.x / (width + GAP)))}
        contentContainerStyle={styles.row}
      >
        {metrics.map(({ label, value, note, trend, icon: Icon, colors, shadow }) => (
          <View key={label} style={{ width, borderRadius: 32, boxShadow: shadow }}>
            <LinearGradient colors={colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.card}>
              <View style={[styles.bubble, styles.top]} />
              <View style={[styles.bubble, styles.bottom]} />
              <View className="flex-row items-start justify-between">
                <View className="rounded-2xl bg-white/20 p-3">
                  <Icon size={24} color="#FFFFFF" />
                </View>
                {trend === null ? null : (
                  <View className="flex-row items-center gap-1.5 rounded-full bg-white/20 px-3 py-1.5">
                    {trend < 0 ? (
                      <TrendingDown size={13} color="#FFFFFF" strokeWidth={2.6} />
                    ) : (
                      <TrendingUp size={13} color="#FFFFFF" strokeWidth={2.6} />
                    )}
                    <Text className="text-xs font-bold text-white">
                      {trend > 0 ? "+" : ""}
                      {String(trend).replace(".", ",")}%
                    </Text>
                  </View>
                )}
              </View>
              <View>
                <Text className="text-sm font-medium text-white/90">{label}</Text>
                <Text numberOfLines={1} className="font-anton text-[34px] leading-[46px] text-white">
                  {value}
                </Text>
                <Text numberOfLines={1} className="text-xs font-medium text-white/80">
                  {note}
                </Text>
              </View>
            </LinearGradient>
          </View>
        ))}
      </ScrollView>
      <View className="flex-row justify-center gap-1.5 pt-1">
        {metrics.map(({ label }, i) => (
          <View
            key={label}
            className={`h-1.5 rounded-full ${i === shown ? "w-5 bg-[#1A1A1A]" : "w-1.5 bg-gray-300"}`}
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  // Below them is room for the shadow, which the scroll view would cut off
  row: { gap: GAP, paddingHorizontal: SIDE, paddingBottom: 18 },
  card: { height: 192, borderRadius: 32, padding: 22, justifyContent: "space-between", overflow: "hidden" },
  bubble: { position: "absolute", borderRadius: 999, backgroundColor: "rgba(255,255,255,0.09)" },
  top: { width: 150, height: 150, top: -56, right: -48 },
  bottom: { width: 110, height: 110, bottom: -44, left: -36 },
});
