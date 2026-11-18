import React from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { EmptyState, PullToRefresh, ShimmerBox, webTiming } from "@repo/app-ui";
import type { AdminDashboard, AdminDashboardStats } from "@repo/api";
import { MotiView, RefreshCw, ShoppingBag, Store, Truck, Users, type LucideIcon } from "@repo/ui";
import { NAV_SPACE } from "@/components/ListPage";
import { PageHeader, useHeaderHeight } from "@/components/PageHeader";
import { TONES, type Tone } from "@/components/Pill";
import { useNavOnScroll } from "@/hooks/useNavOnScroll";
import { shortVnd, thousands, timeOf, vnd } from "@/shared/format";
import { ActivityList } from "./ActivityList";
import { ChartCard } from "./ChartCard";
import { CompletionCard } from "./CompletionCard";
import { MetricCarousel } from "./MetricCarousel";
import { TopStores } from "./TopStores";
import { useDashboard } from "./useDashboard";

export function DashboardScreen() {
  const insets = useSafeAreaInsets();
  const { data, isPending, refetch, dataUpdatedAt } = useDashboard();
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
      <PageHeader
        title="Tổng quan hệ thống"
        note={dataUpdatedAt ? `Cập nhật lúc ${timeOf(new Date(dataUpdatedAt).toISOString())}` : "Đang tải..."}
      />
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
      note="7 ngày vừa qua · theo ngày tạo"
      total={`${thousands(orders)} đơn`}
      color="#D97706"
      points={orderTrendData}
      formatAxis={thousands}
      formatValue={(value) => `${thousands(value)} đơn`}
    />,
    <ChartCard
      id="revenue"
      title="GMV đã quyết toán"
      note="30 ngày vừa qua · theo ngày giao"
      total={shortVnd(revenue)}
      color="#2563EB"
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

const COUNTERS: { key: keyof AdminDashboardStats; label: string; icon: LucideIcon; tone: Tone }[] = [
  { key: "activeOrders", label: "Đang xử lý", icon: ShoppingBag, tone: "blue" },
  { key: "totalRestaurants", label: "Quán có đơn", icon: Store, tone: "amber" },
  { key: "activeDrivers", label: "Tài xế từng được giao", icon: Truck, tone: "purple" },
  { key: "totalCustomers", label: "Khách có đơn", icon: Users, tone: "green" },
];

function Counters({ stats }: { stats: AdminDashboardStats }) {
  return (
    <View className="flex-row flex-wrap gap-3 px-4">
      {COUNTERS.map(({ key, label, icon: Icon, tone }) => (
        <View key={key} className="flex-row items-center gap-3 rounded-[24px] bg-white p-3.5" style={styles.counter}>
          <View
            className="h-11 w-11 items-center justify-center rounded-2xl"
            style={{ backgroundColor: TONES[tone].back }}
          >
            <Icon size={20} color={TONES[tone].dot} strokeWidth={2.3} />
          </View>
          <View className="flex-1">
            <Text className="font-anton text-[22px] leading-[30px] text-[#1A1A1A]">{thousands(stats[key] ?? 0)}</Text>
            <Text numberOfLines={2} className="text-[11px] font-semibold leading-[14px] text-gray-500">
              {label}
            </Text>
          </View>
        </View>
      ))}
    </View>
  );
}

function Skeleton() {
  return (
    <View className="gap-4 px-4">
      <View className="flex-row flex-wrap gap-3">
        {[0, 1, 2, 3].map((i) => (
          <ShimmerBox key={i} tone="gray100" className="h-[78px] rounded-[24px]" style={styles.counter} />
        ))}
      </View>
      <ShimmerBox tone="gray200" className="h-48 rounded-[32px]" />
      <ShimmerBox tone="gray100" className="h-44 rounded-[32px]" />
      <ShimmerBox tone="gray100" className="h-80 rounded-[32px]" />
    </View>
  );
}

const styles = StyleSheet.create({
  // Two in a row, whatever the width
  counter: { flexBasis: "45%", flexGrow: 1, boxShadow: "0 1px 3px rgba(0,0,0,0.04)" },
});
