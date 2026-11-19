import React, { useState } from "react";
import { ScrollView, StyleSheet, Text, View, useWindowDimensions } from "react-native";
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
  look: Look;
}

/** The black, green and gray cards of the reports in the store app. */
interface Look {
  back: string;
  label: string;
  value: string;
  chip: string;
  ink: string;
}

const BLACK: Look = {
  back: "bg-[#1A1A1A]",
  label: "text-white/50",
  value: "text-lime-400",
  chip: "bg-white/10",
  ink: "#FFFFFF",
};
const GREEN: Look = {
  back: "bg-lime-400",
  label: "text-lime-950/60",
  value: "text-[#1A1A1A]",
  chip: "bg-black/10",
  ink: "#1A2E05",
};
const GRAY: Look = {
  back: "bg-[#E3E6E9]",
  label: "text-gray-500",
  value: "text-[#1A1A1A]",
  chip: "bg-white",
  ink: "#1A1A1A",
};

const metricsOf = (stats: AdminDashboardStats): Metric[] => [
  {
    label: "GMV đã quyết toán",
    value: shortVnd(stats.totalRevenue),
    note: "Toàn thời gian",
    trend: stats.revenueGrowth,
    icon: BadgeDollarSign,
    look: BLACK,
  },
  {
    label: "Tổng đơn hàng",
    value: thousands(stats.totalOrders),
    note: `${thousands(stats.todayOrders)} đơn hôm nay`,
    trend: stats.orderGrowth,
    icon: ShoppingBag,
    look: GREEN,
  },
  {
    label: "Khách hàng",
    value: thousands(stats.totalCustomers),
    note: "Đã từng đặt đơn",
    trend: stats.userGrowth,
    icon: Users,
    look: GRAY,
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
        {metrics.map(({ label, value, note, trend, icon: Icon, look }) => (
          <View
            key={label}
            className={`justify-between rounded-[32px] p-6 ${look.back}`}
            style={[styles.card, { width }]}
          >
            <View className="flex-row items-center justify-between gap-3">
              <Text numberOfLines={1} className={`flex-1 text-[11px] font-bold uppercase tracking-wider ${look.label}`}>
                {label}
              </Text>
              <View className={`h-10 w-10 items-center justify-center rounded-2xl ${look.chip}`}>
                <Icon size={20} color={look.ink} />
              </View>
            </View>
            <View>
              <Text numberOfLines={1} className={`font-anton text-[40px] font-bold leading-[54px] ${look.value}`}>
                {value}
              </Text>
              <View className="flex-row items-center justify-between gap-3">
                <Text numberOfLines={1} className={`flex-1 text-[13px] font-medium ${look.label}`}>
                  {note}
                </Text>
                {trend === null ? null : <Trend value={trend} look={look} />}
              </View>
            </View>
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

function Trend({ value, look }: { value: number; look: Look }) {
  const Icon = value < 0 ? TrendingDown : TrendingUp;
  const text = `${value > 0 ? "+" : ""}${String(value).replace(".", ",")}%`;
  return (
    <View
      accessible
      accessibilityLabel={`${text} so với hôm qua`}
      className={`flex-row items-center gap-1.5 rounded-full px-3 py-1.5 ${look.chip}`}
    >
      <Icon size={13} color={look.ink} strokeWidth={2.6} />
      <Text className="text-[11px] font-bold" style={{ color: look.ink }}>
        {text} so hôm qua
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { gap: GAP, paddingHorizontal: SIDE, paddingBottom: 12 },
  card: { height: 172 },
});
