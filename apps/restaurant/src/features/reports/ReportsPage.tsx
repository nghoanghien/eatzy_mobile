import React, { useMemo, useRef, useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  EmptyState,
  ItemSheet,
  PullToRefresh,
  ShimmerBox,
  sileo,
  useIsTablet,
  useReload,
  useShapes,
  useSide,
} from "@repo/app-ui";
import {
  NAV_SPACE,
  PageHeader,
  PickerButton,
  PickerList,
  useHeaderHeight,
  useNavOnScroll,
  useSettled,
} from "@repo/app-ui/kit";
import { BarChart3, Download, MotiView, RefreshCw, ShoppingBag, Star, TrendingUp, UtensilsCrossed } from "@repo/ui";
import { HistoryDetails } from "@/features/history/HistoryDetails";
import { useOrderDetails } from "@/features/orders/useOrderDetails";
import { restaurantApi } from "@/services/restaurant-api";
import { reportDays } from "@/services/restaurant-api/reports";
import { tellFailure } from "@/shared/tell";
import { prepareOrderCsv } from "./csv";
import { MenuReport } from "./MenuReport";
import { OverviewReport, RevenueReport } from "./MoneyReports";
import { MonthPicker, daysOf, thisMonth } from "./MonthPicker";
import { OrdersReport } from "./OrdersReport";
import { REPORT_EDGE, Row, Tiles, useReportHeight } from "./ReportKit";
import { ReviewsReport } from "./ReviewsReport";
import { shareCsv } from "./shareCsv";
import { useRestaurantReports, type ReportTab } from "./useRestaurantReports";

const REPORTS = [
  { value: "full", label: "Overview", icon: BarChart3 },
  { value: "revenue", label: "Revenue", icon: TrendingUp },
  { value: "orders", label: "Orders", icon: ShoppingBag },
  { value: "menu", label: "Menu", icon: UtensilsCrossed },
  { value: "reviews", label: "Reviews", icon: Star },
] as const satisfies readonly { value: ReportTab; label: string; icon: typeof Star }[];

export function ReportsPage() {
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const onScroll = useNavOnScroll();
  const [tab, setTab] = useState<ReportTab>("full");
  const [month, setMonth] = useState(thisMonth);
  const days = useMemo(() => daysOf(month), [month]);
  const period = useMemo(() => reportDays(days.from, days.to), [days]);
  const reports = useRestaurantReports(tab, period);
  const { handle: details, openOrder } = useOrderDetails();
  // The shapes answer the tap, and the report comes once they have been seen
  const question = useMemo(() => ({ tab, days }), [tab, days]);
  const { isWaiting } = useSettled(question);
  const report = REPORTS.find(({ value }) => value === tab)!;

  const isExporting = useRef(false);
  const exportOrders = async () => {
    if (isExporting.current) return;
    isExporting.current = true;
    try {
      const csv = await prepareOrderCsv(period, restaurantApi.reports.orders, reports.current);
      await shareCsv(csv, `eatzy-orders-${days.from}-${days.to}.csv`);
    } catch (error) {
      tellFailure("Could not export the orders", error);
    } finally {
      isExporting.current = false;
    }
  };

  const { full, revenue, orders, menu, reviews } = reports;
  const nothing = (title: string) => (
    <EmptyState className="py-16" icon={report.icon} title={title} description="Try another month." />
  );
  const content = isWaiting ? null : tab === "full" && full.data ? (
    <OverviewReport data={full.data} />
  ) : tab === "revenue" && revenue.data ? (
    revenue.data.length ? (
      <RevenueReport rows={revenue.data} />
    ) : (
      nothing("No revenue in this period")
    )
  ) : tab === "orders" && orders.data ? (
    orders.data.length ? (
      <OrdersReport orders={orders.data} onOpen={(id) => void openOrder(id)} />
    ) : (
      nothing("No orders in this period")
    )
  ) : tab === "menu" && menu.data ? (
    <MenuReport data={menu.data} />
  ) : tab === "reviews" && reviews.data ? (
    <ReviewsReport data={reviews.data} />
  ) : null;
  const { isReloading, reload } = useReload(reports.refresh);
  const isShaped = useShapes(!content || isReloading);
  const isTablet = useIsTablet();
  const side = useSide();
  // These two end where the screen does, and scroll inside
  const isFitted = isTablet && (tab === "menu" || tab === "reviews");
  const pickers = (
    <>
      <View style={isTablet ? styles.widePeriod : styles.period}>
        <MonthPicker value={month} onChange={setMonth} />
      </View>
      <View style={isTablet ? styles.wideReport : styles.report}>
        <PickerButton icon={report.icon} label="Report" value={report.label} align="right" width={190} isPrebuilt>
          {(close) => (
            <PickerList
              options={REPORTS}
              value={tab}
              onChoose={(next) => {
                close();
                setTab(next);
              }}
            />
          )}
        </PickerButton>
      </View>
    </>
  );

  return (
    <View className="flex-1">
      <ScrollView
        onScroll={onScroll}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          paddingTop: headerHeight,
          paddingHorizontal: side,
          paddingBottom: (isFitted ? REPORT_EDGE : NAV_SPACE) + insets.bottom,
        }}
        refreshControl={<PullToRefresh onRefresh={reload} />}
      >
        {isTablet ? null : <View className="mb-4 flex-row gap-2">{pickers}</View>}
        {content && !isShaped ? (
          <MotiView
            key={`${tab}-${days.from}`}
            from={{ opacity: 0, translateY: 20 }}
            animate={{ opacity: 1, translateY: 0 }}
            transition={{ type: "timing", duration: 300 }}
          >
            {content}
          </MotiView>
        ) : reports.error && !isReloading && !isWaiting ? (
          <EmptyState
            className="py-16"
            icon={RefreshCw}
            title="Could not load the report"
            description="Check your connection and try again."
            buttonText="Try again"
            onButtonPress={() => void reports.refresh()}
          />
        ) : (
          <ReportShimmer tab={tab} />
        )}
      </ScrollView>
      <PageHeader
        title={isTablet ? "Reports" : "Reports center"}
        aside={pickers}
        actions={[
          {
            icon: Download,
            label: "Export the orders of this month as CSV",
            text: "Export CSV",
            onPress: () => {
              sileo.info({ title: "Preparing the CSV", description: "All orders of the chosen month, at most 500." });
              void exportOrders();
            },
          },
        ]}
      />
      <ItemSheet handle={details} first={null} delay={0}>
        {(sheet) => <HistoryDetails sheet={sheet} order={sheet.item} />}
      </ItemSheet>
    </View>
  );
}

function ReportShimmer({ tab }: { tab: ReportTab }) {
  const isTablet = useIsTablet();
  const height = useReportHeight();
  if (isTablet && tab === "reviews")
    return (
      <View className="flex-row gap-2" style={{ height }}>
        <View className="flex-1 gap-2">
          <ShimmerBox tone="gray100" className="h-[126px] rounded-[32px]" />
          <Row>
            <ShimmerBox tone="gray100" className="h-[88px] flex-1 rounded-[32px]" />
            <ShimmerBox tone="gray100" className="h-[88px] flex-1 rounded-[32px]" />
          </Row>
          <ShimmerBox tone="gray100" className="h-[92px] rounded-[32px]" />
          <ShimmerBox tone="gray100" className="flex-1 rounded-[32px]" />
        </View>
        <ShimmerBox tone="gray100" className="h-full flex-1 rounded-[32px]" />
      </View>
    );
  const isMenu = isTablet && tab === "menu";
  return (
    <View className="gap-2" style={isMenu ? { height } : undefined}>
      <Tiles>
        {[0, 1, 2, 3].map((tile) => (
          <ShimmerBox
            key={tile}
            tone="gray100"
            className={`${isTablet ? "h-[96px]" : "h-[118px]"} flex-1 rounded-[32px]`}
          />
        ))}
      </Tiles>
      {isMenu ? (
        <View className="flex-1 flex-row gap-2">
          <ShimmerBox tone="gray100" className="h-full flex-1 rounded-[32px]" />
          <ShimmerBox tone="gray100" className="h-full flex-1 rounded-[32px]" />
        </View>
      ) : (
        <>
          <ShimmerBox tone="gray100" className="h-[300px] rounded-[32px]" />
          <ShimmerBox tone="gray100" className="h-[240px] rounded-[32px]" />
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  period: { flex: 11 },
  report: { flex: 9 },
  widePeriod: { width: 156 },
  wideReport: { width: 156 },
});
