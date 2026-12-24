import React, { useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import type { AdminDashboardStats } from "@repo/api";
import { BadgeDollarSign, ShoppingBag, TrendingDown, TrendingUp, Users, type LucideIcon } from "@repo/ui";
import { useIsTablet, usePageWidth, useSide } from "@repo/app-ui";
import { count, shortVnd, thousands } from "@repo/app-ui/kit";

const GAP = 12;
/** Of the next card that can be seen, so that it is clear there is one. */
const PEEK = 36;
/** On a tablet, where more than one of them is in view. */
const LEAST = 320;

/** All three fill the page where there is room for them. */
export function useMetricWidth() {
  const page = usePageWidth();
  const side = useSide();
  return useIsTablet() ? Math.max(LEAST, (page - 2 * side - 2 * GAP) / 3) : page - side - GAP - PEEK;
}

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
    label: "Settled GMV",
    value: shortVnd(stats.totalRevenue),
    note: "All time",
    trend: stats.revenueGrowth,
    icon: BadgeDollarSign,
    look: BLACK,
  },
  {
    label: "Total orders",
    value: thousands(stats.totalOrders),
    note: `${count(stats.todayOrders, "order")} today`,
    trend: stats.orderGrowth,
    icon: ShoppingBag,
    look: GREEN,
  },
  {
    label: "Customers",
    value: thousands(stats.totalCustomers),
    note: "Have placed an order",
    trend: stats.userGrowth,
    icon: Users,
    look: GRAY,
  },
];

/** The three big numbers. The web stacks them, with only the first in full; here each is a swipe away. */
export function MetricCarousel({ stats }: { stats: AdminDashboardStats }) {
  const width = useMetricWidth();
  const page = usePageWidth();
  const side = useSide();
  const [shown, setShown] = useState(0);
  const metrics = metricsOf(stats);
  const isAllShown = metrics.length * (width + GAP) - GAP + 2 * side <= page + 1;

  return (
    <View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        snapToInterval={width + GAP}
        decelerationRate="fast"
        scrollEventThrottle={32}
        onScroll={(e) => setShown(Math.round(e.nativeEvent.contentOffset.x / (width + GAP)))}
        contentContainerStyle={[styles.row, { paddingHorizontal: side }]}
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
              <Text
                numberOfLines={1}
                className={`font-anton text-[40px] font-black leading-[54px] tracking-tighter ${look.value}`}
              >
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
      {isAllShown ? null : (
        <View className="flex-row justify-center gap-1.5 pt-1">
          {metrics.map(({ label }, i) => (
            <View
              key={label}
              className={`h-1.5 rounded-full ${i === shown ? "w-5 bg-[#1A1A1A]" : "w-1.5 bg-gray-300"}`}
            />
          ))}
        </View>
      )}
    </View>
  );
}

function Trend({ value, look }: { value: number; look: Look }) {
  const Icon = value < 0 ? TrendingDown : TrendingUp;
  const text = `${value > 0 ? "+" : ""}${value}%`;
  return (
    <View
      accessible
      accessibilityLabel={`${text} compared to yesterday`}
      className={`flex-row items-center gap-1.5 rounded-full px-3 py-1.5 ${look.chip}`}
    >
      <Icon size={13} color={look.ink} strokeWidth={2.6} />
      <Text className="text-[11px] font-bold" style={{ color: look.ink }}>
        {text} vs yesterday
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { gap: GAP, paddingBottom: 12 },
  card: { height: 172 },
});
