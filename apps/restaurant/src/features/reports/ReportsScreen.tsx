import React, { useState } from "react";
import {
  ActivityIndicator,
  ScrollView,
  Text,
  View,
  Pressable,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Button, List } from "@repo/ui";
import { RestaurantBottomNav } from "../navigation";
import { Failure, Field, panel } from "../menu/MenuParts";
import { vietnamDateTime } from "../history/history";
import {
  currentReportDays,
  reportDays,
  type ReportOrder,
} from "../../services/restaurant-api/reports";
import { useRestaurantReports, type ReportTab } from "./useRestaurantReports";
import { FinanceChoices, CountChart, money, metric } from "./ReportParts";
import { orderMetrics } from "./orderMetrics";
import { OrderCsvPanel } from "./OrderCsvPanel";
export function ReportsScreen() {
  const [tab, setTab] = useState<ReportTab>("full");
  const [draft, setDraft] = useState(currentReportDays),
    [days, setDays] = useState(currentReportDays);
  const [period, setPeriod] = useState(() => reportDays(days.from, days.to)),
    [error, setError] = useState<unknown>();
  const [selected, setSelected] = useState<string>();
  const report = useRestaurantReports(tab, period);
  const orders = report.orders.data ?? [],
    metrics = orderMetrics(orders),
    detail = orders.find((row) => row.id === selected);
  const full = report.full.data,
    menu = report.menu.data,
    reviews = report.reviews.data;
  const apply = () => {
    try {
      const next = reportDays(draft.from, draft.to);
      setPeriod(next);
      setDays({ ...draft });
      setSelected(undefined);
      setError(undefined);
    } catch (cause) {
      setError(cause);
    }
  };
  const header = (
    <View style={{ padding: 16, gap: 16 }}>
      <Text style={{ fontSize: 26, fontWeight: "800" }}>Báo cáo quán</Text>
      <FinanceChoices
        label="Nội dung báo cáo"
        value={tab}
        options={[
          { value: "full", label: "Tổng quan" },
          { value: "revenue", label: "Doanh thu" },
          { value: "orders", label: "Đơn & CSV" },
          { value: "menu", label: "Món ăn" },
          { value: "reviews", label: "Đánh giá" },
        ]}
        onChange={(value) => {
          setTab(value);
          setSelected(undefined);
        }}
      />
      {!["menu", "reviews"].includes(tab) ? (
        <View style={panel}>
          <Text>Kỳ theo ngày tạo đơn, giờ Việt Nam (UTC+7).</Text>
          <Text>{`Đang áp dụng: ${days.from} → ${days.to}`}</Text>
          <Field
            label="Từ ngày (YYYY-MM-DD)"
            value={draft.from}
            onChangeText={(from) => setDraft((value) => ({ ...value, from }))}
          />
          <Field
            label="Đến ngày (YYYY-MM-DD)"
            value={draft.to}
            onChangeText={(to) => setDraft((value) => ({ ...value, to }))}
          />
          <Button onPress={apply}>Áp dụng kỳ báo cáo</Button>
        </View>
      ) : (
        <Text>Báo cáo này không giới hạn theo kỳ ngày.</Text>
      )}
      {Boolean(error) && <Failure error={error} />}
      <Button
        variant="secondary"
        disabled={report.active.isFetching}
        onPress={() => void report.refresh()}
      >
        Tải lại báo cáo
      </Button>
      {report.isLoading && (
        <ActivityIndicator accessibilityLabel="Đang tải báo cáo" />
      )}
      {report.active.isFetching && !report.isLoading && (
        <Text>Đang cập nhật báo cáo…</Text>
      )}
      {report.error && (
        <Failure error={report.error} retry={() => void report.refresh()} />
      )}
      {tab === "full" && full && (
        <View style={panel}>
          <Text>{`Tổng đơn: ${full.totalOrders} · Đã giao: ${full.completedOrders} · Hủy/từ chối: ${full.cancelledOrders}`}</Text>
          <Text>{`Tổng tiền báo cáo: ${money(full.totalRevenue)}`}</Text>
          <Text>{`Thực nhận theo báo cáo: ${money(full.netRevenue)}`}</Text>
          <Text>{`Tỷ lệ hủy: ${metric(full.cancelRate, "%")} · Giá trị đơn TB: ${money(full.averageOrderValue)}`}</Text>
          <Text>{`Đánh giá TB: ${metric(full.averageRating)} (${full.totalReviews} lượt)`}</Text>
          <Text>{`Món nổi bật: ${full.topPerformingDish ?? "Chưa có dữ liệu"}`}</Text>
          <CountChart
            title="Trạng thái đơn trong kỳ"
            rows={full.orderStatusBreakdown.map((row) => ({
              label: row.status,
              count: row.count,
            }))}
          />
          {!full.totalOrders && <Text>Không có đơn trong kỳ đã chọn.</Text>}
          <Text>
            Số liệu quyết toán chưa có được giữ ở trạng thái chờ; không tính lại
            bằng mức chiết khấu hiện tại.
          </Text>
        </View>
      )}
      {tab === "revenue" && report.revenue.data && (
        <View style={panel}>
          <Text style={{ fontSize: 20, fontWeight: "700" }}>
            Doanh thu từng ngày
          </Text>
          {!report.revenue.data.length && (
            <Text>Không có dữ liệu doanh thu trong kỳ.</Text>
          )}
          {report.revenue.data.map((row) => (
            <View key={row.date} style={{ gap: 6, paddingVertical: 8 }}>
              <Text
                style={{ fontWeight: "700" }}
              >{`${row.date} · ${row.totalOrders} đơn`}</Text>
              <Text>{`Tiền món: ${money(row.foodRevenue)} · Phí giao: ${money(row.deliveryFee)}`}</Text>
              <Text>{`Giảm giá: ${money(row.discountAmount)} · Chiết khấu: ${money(row.commissionAmount)}`}</Text>
              <Text>{`Thực nhận theo báo cáo: ${money(row.netRevenue)}`}</Text>
            </View>
          ))}
        </View>
      )}
      {tab === "orders" && report.orders.data && (
        <>
          <View style={panel}>
            <Text>{`${metrics.total} đơn · ${metrics.delivered} đã giao · ${metrics.cancelled} hủy/từ chối`}</Text>
            <Text>{`GMV (DELIVERED + PAID): ${money(metrics.gmv)}`}</Text>
            <Text>
              GMV là tổng tiền đơn đã giao và thanh toán theo kỳ tạo, không phải
              tiền quán thực nhận.
            </Text>
            <CountChart title="Phương thức thanh toán" rows={metrics.methods} />
            <CountChart title="Giờ đặt đơn — Việt Nam" rows={metrics.hours} />
          </View>
          <OrderCsvPanel
            key={`${report.epoch}:${period.startDate}:${period.endDate}`}
            period={period}
            epoch={report.epoch}
          />
          {detail && (
            <View style={panel}>
              <Text
                style={{ fontSize: 20, fontWeight: "700" }}
              >{`Chi tiết ${detail.orderCode}`}</Text>
              <Text>{`${detail.customerName} · ${detail.customerPhone || "Chưa có số điện thoại"}`}</Text>
              <Text>{`Tạo: ${vietnamDateTime(detail.orderTime)} · Giao: ${detail.deliveredTime ? vietnamDateTime(detail.deliveredTime) : "Chưa có"}`}</Text>
              <Text>{`${detail.status} · ${detail.paymentMethod} · ${detail.paymentStatus}`}</Text>
              <Text>{`Món: ${money(detail.subtotal)} · Giao: ${money(detail.deliveryFee)} · Giảm: ${money(detail.discountAmount)}`}</Text>
              <Text>{`Tổng: ${money(detail.totalAmount)} · Số món: ${detail.itemsCount}`}</Text>
              <Text>{detail.cancellationReason ?? "Không có lý do hủy"}</Text>
              <Button
                variant="secondary"
                onPress={() => setSelected(undefined)}
              >
                Đóng chi tiết báo cáo
              </Button>
            </View>
          )}
          <Text style={{ fontSize: 20, fontWeight: "700" }}>
            Chi tiết đơn trong kỳ
          </Text>
        </>
      )}
      {tab === "menu" && menu && (
        <View style={panel}>
          <Text>{`${menu.totalDishes} món · ${menu.activeDishes} đang bán · ${menu.outOfStockDishes} hết hàng`}</Text>
          <Text style={{ fontSize: 20, fontWeight: "700" }}>Món bán chạy</Text>
          {!menu.topSellingDishes.length && (
            <Text>Chưa có món bán trong báo cáo.</Text>
          )}
          {menu.topSellingDishes.map((row) => (
            <View key={row.dishId} style={{ gap: 6 }}>
              <Text style={{ fontWeight: "700" }}>{row.dishName}</Text>
              <Text>{`${row.totalOrdered} phần · ${money(row.totalRevenue)} · ${row.categoryName}`}</Text>
              <Text>{`Rating: ${metric(row.averageRating)} · Lượt: ${metric(row.reviewCount)} · Xu hướng: ${row.trend ?? "Chưa có dữ liệu"} ${metric(row.trendPercent, "%")}`}</Text>
            </View>
          ))}
          <Text style={{ fontSize: 20, fontWeight: "700" }}>Món ít bán</Text>
          {menu.lowPerformingDishes.map((row) => (
            <Text
              key={row.dishId}
            >{`${row.dishName}: ${row.totalOrdered} phần · ${money(row.totalRevenue)}`}</Text>
          ))}
          <Text style={{ fontSize: 20, fontWeight: "700" }}>Theo danh mục</Text>
          {menu.categoryBreakdown.map((row) => (
            <Text
              key={row.categoryId}
            >{`${row.categoryName}: ${row.totalOrdered} phần · ${money(row.totalRevenue)} · ${metric(row.percentOfTotal, "%")}`}</Text>
          ))}
        </View>
      )}
      {tab === "reviews" && reviews && (
        <View style={panel}>
          <Text>{`${reviews.totalReviews} đánh giá · Trung bình ${metric(reviews.averageRating)}`}</Text>
          <Text>{`Tỷ lệ phản hồi: ${metric(reviews.responseRate, "%")} · Thời gian phản hồi: ${metric(reviews.averageResponseTime, " phút")}`}</Text>
          <CountChart
            title="Phân bố sao"
            rows={Object.values(reviews.ratingDistribution).map(
              (count, index) => ({ label: `${index + 1} sao`, count }),
            )}
          />
        </View>
      )}
    </View>
  );
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#f3f4f6" }}>
      {tab === "orders" ? (
        <List<ReportOrder>
          data={orders}
          estimatedItemSize={160}
          extraData={[selected, period]}
          keyExtractor={(row) => row.id}
          ListHeaderComponent={header}
          emptyTitle={
            report.isLoading || report.error ? "" : "Không có đơn trong kỳ"
          }
          bottomSpacing={150}
          renderItem={({ item }) => (
            <Pressable
              accessibilityRole="button"
              onPress={() =>
                setSelected((value) =>
                  value === item.id ? undefined : item.id,
                )
              }
              style={{ ...panel, marginHorizontal: 16, marginBottom: 12 }}
            >
              <Text
                style={{ fontWeight: "700" }}
              >{`${item.orderCode} · ${item.customerName}`}</Text>
              <Text>{vietnamDateTime(item.orderTime)}</Text>
              <Text>{`${item.status} · ${item.paymentMethod} · ${item.paymentStatus}`}</Text>
              <Text>{money(item.totalAmount)}</Text>
              {selected === item.id && (
                <Text>{`Món: ${money(item.subtotal)} · Phí giao: ${money(item.deliveryFee)} · Giảm: ${money(item.discountAmount)} · ${item.cancellationReason ?? "Không có lý do hủy"}`}</Text>
              )}
            </Pressable>
          )}
        />
      ) : (
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ paddingBottom: 150 }}
        >
          {header}
        </ScrollView>
      )}
      <RestaurantBottomNav />
    </SafeAreaView>
  );
}
