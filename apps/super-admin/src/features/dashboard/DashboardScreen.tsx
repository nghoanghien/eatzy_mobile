import React from "react";
import { ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  Columns,
  EmptyState,
  PullToRefresh,
  ShimmerBox,
  useColumns,
  useParts,
  useReload,
  useShapes,
  useSide,
  webTiming,
} from "@repo/app-ui";
import type { AdminDashboard, AdminDashboardStats } from "@repo/api";
import { MotiView, RefreshCw, ShoppingBag, Store, Truck, Users, type LucideIcon } from "@repo/ui";
import {
  count,
  NAV_SPACE,
  PageHeader,
  shortVnd,
  thousands,
  useHeaderHeight,
  useNavOnScroll,
  vnd,
} from "@repo/app-ui/kit";
import { ActivityList } from "./ActivityList";
import { ChartCard } from "./ChartCard";
import { CompletionCard } from "./CompletionCard";
import { MetricCarousel, useMetricWidth } from "./MetricCarousel";
import { TopStores } from "./TopStores";
import { useDashboard } from "./useDashboard";

export function DashboardScreen() {
  const insets = useSafeAreaInsets();
  const { data, isPending, refetch } = useDashboard();
  const { isReloading, reload } = useReload(refetch);
  const isWaiting = useShapes(isPending || isReloading);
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
            onRefresh={reload}
            pullText="Pull to refresh"
            releaseText="Release to refresh"
            refreshingText="Refreshing"
          />
        }
      >
        {isWaiting ? (
          <Skeleton />
        ) : data ? (
          <Content data={data} />
        ) : (
          <EmptyState
            className="px-4 py-24"
            icon={RefreshCw}
            title="Something went wrong"
            description="Could not load the overview. Please try again."
            buttonText="Try again"
            onButtonPress={() => void refetch()}
          />
        )}
      </ScrollView>
      <PageHeader title="Overview" />
    </View>
  );
}

/** In sight when the page opens. The charts and the lists below come after them. */
const FIRST_CARDS = 3;
const CARDS = 7;

function Content({ data }: { data: AdminDashboard }) {
  const { stats, revenueChartData, orderTrendData, topRestaurants, recentActivities } = data;
  const revenue = revenueChartData.reduce((sum, { value }) => sum + (value || 0), 0);
  const orders = orderTrendData.reduce((sum, { value }) => sum + (value || 0), 0);
  const isWide = useColumns(360) > 1;
  const side = useSide();
  const built = useParts(CARDS, FIRST_CARDS);
  const show = (card: React.ReactElement, i: number, isTall = false) =>
    i >= built ? null : (
      <MotiView
        key={card.key}
        from={{ opacity: 0, translateY: 24 }}
        animate={{ opacity: 1, translateY: 0 }}
        transition={webTiming(450, i < FIRST_CARDS ? i * 70 : 0)}
        className={isTall ? "grow" : ""}
      >
        {card}
      </MotiView>
    );
  const completion = <CompletionCard key="completion" {...stats} />;
  const orderChart = (
    <ChartCard
      key="orders"
      id="orders"
      title="Orders"
      note="Last 7 days"
      total={count(orders, "order")}
      color="#1A1A1A"
      points={orderTrendData}
      formatAxis={thousands}
      formatValue={(value) => count(value, "order")}
    />
  );
  const revenueChart = (
    <ChartCard
      key="revenue"
      id="revenue"
      title="Settled GMV"
      note="Last 30 days"
      total={shortVnd(revenue)}
      color="#65A30D"
      points={revenueChartData}
      formatAxis={shortVnd}
      formatValue={vnd}
    />
  );
  const stores = <TopStores key="stores" stores={topRestaurants} />;
  const activity = <ActivityList key="activity" activities={recentActivities} isFitted={isWide} />;
  return (
    <View className="gap-4">
      {show(<Counters key="counters" stats={stats} />, 0)}
      {show(<MetricCarousel key="metrics" stats={stats} />, 1)}
      {isWide ? (
        // Both end at the same height: the last card on the right takes what is left of it
        <View className="flex-row gap-4" style={{ paddingHorizontal: side }}>
          <View className="flex-1 gap-4">{[completion, orderChart, stores].map((card, i) => show(card, i + 2))}</View>
          <View className="flex-1 gap-4">
            {show(revenueChart, 3)}
            {show(activity, 4, true)}
          </View>
        </View>
      ) : (
        <View className="gap-4" style={{ paddingHorizontal: side }}>
          {[completion, orderChart, revenueChart, stores, activity].map((card, i) => show(card, i + 2))}
        </View>
      )}
    </View>
  );
}

const COUNTERS: { key: keyof AdminDashboardStats; label: string; icon: LucideIcon }[] = [
  { key: "activeOrders", label: "In progress", icon: ShoppingBag },
  { key: "totalRestaurants", label: "Active stores", icon: Store },
  { key: "activeDrivers", label: "Active drivers", icon: Truck },
  { key: "totalCustomers", label: "Active customers", icon: Users },
];

/** Two in a row, or all four where they fit, whatever the width. */
const useCounterStyle = () => ({ flexBasis: useColumns(150, 4) === 4 ? "20%" : "45%", flexGrow: 1 }) as const;

function Counters({ stats }: { stats: AdminDashboardStats }) {
  const style = useCounterStyle();
  const side = useSide();
  return (
    <View className="flex-row flex-wrap gap-2" style={{ paddingHorizontal: side }}>
      {COUNTERS.map(({ key, label, icon: Icon }) => (
        <View key={key} className="rounded-[32px] bg-[#ECEEF0] px-4 py-5" style={style}>
          <Text numberOfLines={1} className="text-[11px] font-bold uppercase text-gray-500">
            {label}
          </Text>
          <View className="mt-1 flex-row items-center justify-between gap-2">
            <Text className="font-anton text-[28px] font-bold leading-[40px] text-[#1A1A1A]">
              {thousands(stats[key] ?? 0)}
            </Text>
            <Icon size={18} color="#9CA3AF" strokeWidth={2.4} />
          </View>
        </View>
      ))}
    </View>
  );
}

/** The shapes of the cards above, while they are loading. */
function Skeleton() {
  const style = useCounterStyle();
  const metricWidth = useMetricWidth();
  const side = useSide();
  return (
    <View className="gap-4" style={{ paddingHorizontal: side }}>
      <View className="flex-row flex-wrap gap-2">
        {COUNTERS.map(({ key }) => (
          <View key={key} className="gap-3 rounded-[32px] bg-[#ECEEF0] px-4 py-5" style={style}>
            <ShimmerBox className="h-3 w-20 rounded-md" />
            <ShimmerBox className="h-8 w-14 rounded-lg" />
          </View>
        ))}
      </View>
      <View className="h-[172px] justify-between rounded-[32px] bg-[#1A1A1A] p-6" style={{ width: metricWidth }}>
        <View className="h-3 w-40 overflow-hidden rounded-md">
          <ShimmerBox tone="white10" className="h-full" />
        </View>
        <View className="gap-3">
          <ShimmerBox tone="white10" className="h-10 w-36 rounded-xl" />
          <ShimmerBox tone="white10" className="h-3 w-28 rounded-md" />
        </View>
      </View>
      <Columns gap={16}>
        {[56, 208].map((height) => (
          <View key={height} className="gap-4 rounded-[32px] border border-gray-100/50 bg-white p-5">
            <ShimmerBox tone="gray100" className="h-4 w-32 rounded-md" />
            <ShimmerBox tone="gray100" className="h-8 w-24 rounded-lg" />
            <ShimmerBox tone="gray100" className="rounded-2xl" style={{ height }} />
          </View>
        ))}
      </Columns>
    </View>
  );
}
