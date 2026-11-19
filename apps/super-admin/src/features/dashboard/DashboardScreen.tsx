import React from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { EmptyState, PullToRefresh, ShimmerBox, webTiming } from "@repo/app-ui";
import type { AdminDashboard, AdminDashboardStats } from "@repo/api";
import { MotiView, RefreshCw, ShoppingBag, Store, Truck, Users, type LucideIcon } from "@repo/ui";
import { NAV_SPACE } from "@/components/ListPage";
import { PageHeader, useHeaderHeight } from "@/components/PageHeader";
import { useNavOnScroll } from "@/hooks/useNavOnScroll";
import { shortVnd, thousands, vnd } from "@/shared/format";
import { ActivityList } from "./ActivityList";
import { ChartCard } from "./ChartCard";
import { CompletionCard } from "./CompletionCard";
import { MetricCarousel } from "./MetricCarousel";
import { TopStores } from "./TopStores";
import { useDashboard } from "./useDashboard";

export function DashboardScreen() {
  const insets = useSafeAreaInsets();
  const { data, isPending, refetch } = useDashboard();
  const onScroll = useNavOnScroll();
  const paddingTop = useHeaderHeight();

  return (
    <View className="flex-1 bg-[#F7F7F7]">
      <ScrollView
        onScroll={onScroll}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingTop, paddingBottom: NAV_SPACE + insets.bottom }}
        refreshControl={
          <PullToRefresh
            onRefresh={refetch}
            pullText="Kéo để làm mới"
            releaseText="Thả để làm mới"
            refreshingText="Đang làm mới"
          />
        }
      >
        {data ? (
          <Content data={data} />
        ) : isPending ? (
          <Skeleton />
        ) : (
          <EmptyState
            className="px-4 py-24"
            icon={RefreshCw}
            title="Đã có lỗi xảy ra"
            description="Không thể tải dữ liệu tổng quan. Vui lòng thử lại."
            buttonText="Thử lại"
            onButtonPress={() => void refetch()}
          />
        )}
      </ScrollView>
      <PageHeader title="Tổng quan" />
    </View>
  );
}

function Content({ data }: { data: AdminDashboard }) {
  const { stats, revenueChartData, orderTrendData, topRestaurants, recentActivities } = data;
  const revenue = revenueChartData.reduce((sum, { value }) => sum + (value || 0), 0);
  const orders = orderTrendData.reduce((sum, { value }) => sum + (value || 0), 0);
  const cards = [
    <Counters stats={stats} />,
    <MetricCarousel stats={stats} />,
    <CompletionCard {...stats} />,
    <ChartCard
      id="orders"
      title="Đơn hàng"
      note="7 ngày vừa qua"
      total={`${thousands(orders)} đơn`}
      color="#1A1A1A"
      points={orderTrendData}
      formatAxis={thousands}
      formatValue={(value) => `${thousands(value)} đơn`}
    />,
    <ChartCard
      id="revenue"
      title="GMV đã quyết toán"
      note="30 ngày vừa qua"
      total={shortVnd(revenue)}
      color="#65A30D"
      points={revenueChartData}
      formatAxis={shortVnd}
      formatValue={vnd}
    />,
    <TopStores stores={topRestaurants} />,
    <ActivityList activities={recentActivities} />,
  ];
  return (
    <View className="gap-4">
      {cards.map((card, i) => (
        <MotiView
          key={i}
          from={{ opacity: 0, translateY: 24 }}
          animate={{ opacity: 1, translateY: 0 }}
          transition={webTiming(450, i * 70)}
        >
          {card}
        </MotiView>
      ))}
    </View>
  );
}

const COUNTERS: { key: keyof AdminDashboardStats; label: string; icon: LucideIcon }[] = [
  { key: "activeOrders", label: "Đang xử lý", icon: ShoppingBag },
  { key: "totalRestaurants", label: "Quán có đơn", icon: Store },
  { key: "activeDrivers", label: "Tài xế đã giao", icon: Truck },
  { key: "totalCustomers", label: "Khách có đơn", icon: Users },
];

function Counters({ stats }: { stats: AdminDashboardStats }) {
  return (
    <View className="flex-row flex-wrap gap-3 px-4">
      {COUNTERS.map(({ key, label, icon: Icon }) => (
        <View key={key} className="rounded-[32px] bg-[#ECEEF0] p-5" style={styles.counter}>
          <View className="flex-row items-center justify-between gap-2">
            <Text numberOfLines={1} className="flex-1 text-[11px] font-bold uppercase tracking-wide text-gray-500">
              {label}
            </Text>
            <Icon size={16} color="#9CA3AF" strokeWidth={2.4} />
          </View>
          <Text className="mt-1 font-anton text-[28px] font-bold leading-[40px] text-[#1A1A1A]">
            {thousands(stats[key] ?? 0)}
          </Text>
        </View>
      ))}
    </View>
  );
}

/** The shapes of the cards above, while they are loading. */
function Skeleton() {
  return (
    <View className="gap-4 px-4">
      <View className="flex-row flex-wrap gap-3">
        {COUNTERS.map(({ key }) => (
          <View key={key} className="gap-3 rounded-[32px] bg-[#ECEEF0] p-5" style={styles.counter}>
            <ShimmerBox className="h-3 w-20 rounded-md" />
            <ShimmerBox className="h-8 w-14 rounded-lg" />
          </View>
        ))}
      </View>
      <View className="h-[172px] justify-between rounded-[32px] bg-[#1A1A1A] p-6">
        <View className="h-3 w-40 overflow-hidden rounded-md">
          <ShimmerBox tone="white10" className="h-full" />
        </View>
        <View className="gap-3">
          <ShimmerBox tone="white10" className="h-10 w-36 rounded-xl" />
          <ShimmerBox tone="white10" className="h-3 w-28 rounded-md" />
        </View>
      </View>
      {[56, 208].map((height) => (
        <View key={height} className="gap-4 rounded-[32px] border border-gray-100/50 bg-white p-5">
          <ShimmerBox tone="gray100" className="h-4 w-32 rounded-md" />
          <ShimmerBox tone="gray100" className="h-8 w-24 rounded-lg" />
          <ShimmerBox tone="gray100" className="rounded-2xl" style={{ height }} />
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  // Two in a row, whatever the width
  counter: { flexBasis: "45%", flexGrow: 1 },
});
