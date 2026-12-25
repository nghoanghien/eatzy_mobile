import React, { useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Button, List } from "@repo/ui";
import { formatVnd } from "@repo/lib";
import { RestaurantBottomNav } from "../navigation";
import { Field, Failure, panel } from "../menu/MenuParts";
import { OrderDetailDrawer } from "../orders/components/OrderDetailDrawer";
import { mapOrderResponseToRestaurantOrder } from "../orders/utils/order.mappers";
import {
  emptyHistoryFilters,
  historyFilter,
  orderStates,
  paymentMethods,
  vietnamDateTime,
  type HistoryFilters,
} from "./history";
import { useRestaurantHistory } from "./useRestaurantHistory";

function Choices({
  label,
  value,
  values,
  onChange,
}: {
  label: string;
  value: string;
  values: readonly string[];
  onChange: (value: string) => void;
}) {
  return (
    <View style={{ gap: 6 }}>
      <Text style={{ fontWeight: "600" }}>{label}</Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: 8 }}
      >
        {["", ...values].map((item) => (
          <Pressable
            key={item || "all"}
            accessibilityRole="button"
            accessibilityState={{ selected: value === item }}
            onPress={() => onChange(item)}
            style={{
              padding: 10,
              borderRadius: 12,
              backgroundColor: item === value ? "#bef264" : "#e5e7eb",
            }}
          >
            <Text>{item || "Tất cả"}</Text>
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}
export function HistoryScreen() {
  const [draft, setDraft] = useState<HistoryFilters>(emptyHistoryFilters);
  const [filter, setFilter] = useState<string>();
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [revision, setRevision] = useState(0);
  const [error, setError] = useState<unknown>();
  const [selected, setSelected] = useState<number>();
  const history = useRestaurantHistory(filter, selected, revision);
  const edit = (patch: Partial<HistoryFilters>) =>
    setDraft((value) => ({ ...value, ...patch }));
  const selectedOrder =
    history.detail.data && history.detail.data.id === selected
      ? mapOrderResponseToRestaurantOrder(history.detail.data)
      : null;
  function apply() {
    try {
      setFilter(historyFilter(draft));
      setRevision((value) => value + 1);
      setError(undefined);
      setFiltersOpen(false);
      setSelected(undefined);
    } catch (cause) {
      setError(cause);
    }
  }
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#f3f4f6" }}>
      <View style={{ padding: 16, gap: 10 }}>
        <Text style={{ fontSize: 26, fontWeight: "800" }}>
          Lịch sử đơn hàng
        </Text>
        <Text>
          Đã tải {history.orders.length}
          {history.total === undefined ? "" : `/${history.total}`} đơn · giờ
          Việt Nam (UTC+7)
        </Text>
        <Button
          variant="secondary"
          onPress={() => setFiltersOpen((value) => !value)}
        >
          {filtersOpen
            ? "Đóng bộ lọc"
            : filter
              ? "Bộ lọc đang áp dụng"
              : "Lọc đơn hàng"}
        </Button>
      </View>
      {filtersOpen && (
        <ScrollView
          keyboardShouldPersistTaps="handled"
          style={{ maxHeight: 350 }}
          contentContainerStyle={{ padding: 16, gap: 12 }}
        >
          <Field
            label="Từ ngày (YYYY-MM-DD)"
            value={draft.from}
            autoCapitalize="none"
            onChangeText={(from) => edit({ from })}
            placeholder="2026-12-22"
          />
          <Field
            label="Đến ngày (YYYY-MM-DD)"
            value={draft.to}
            autoCapitalize="none"
            onChangeText={(to) => edit({ to })}
            placeholder="2026-12-25"
          />
          <Choices
            label="Trạng thái đơn (wire)"
            value={draft.status}
            values={orderStates}
            onChange={(status) => edit({ status })}
          />
          <Choices
            label="Phương thức thanh toán"
            value={draft.payment}
            values={paymentMethods}
            onChange={(payment) => edit({ payment })}
          />
          <Choices
            label="Trạng thái thanh toán"
            value={draft.paymentStatus}
            values={["PENDING", "PAID", "FAILED", "REFUNDED"]}
            onChange={(paymentStatus) => edit({ paymentStatus })}
          />
          {Boolean(error) && <Failure error={error} />}
          <Button onPress={apply}>Áp dụng bộ lọc</Button>
          <Button
            variant="secondary"
            onPress={() => {
              setDraft(emptyHistoryFilters());
              setFilter(undefined);
              setRevision((value) => value + 1);
              setError(undefined);
              setSelected(undefined);
              setFiltersOpen(false);
            }}
          >
            Xóa bộ lọc
          </Button>
        </ScrollView>
      )}
      {history.error && (
        <Failure error={history.error} retry={() => void history.refresh()} />
      )}
      {history.isLoading && (
        <ActivityIndicator accessibilityLabel="Đang tải lịch sử" />
      )}
      {selected !== undefined && history.detail.isLoading && (
        <ActivityIndicator accessibilityLabel="Đang tải chi tiết đơn" />
      )}
      {history.detail.error && selected !== undefined && (
        <Failure
          error={history.detail.error}
          retry={() => void history.detail.refetch()}
        />
      )}
      <View style={{ flex: 1 }}>
        <List
          data={history.orders}
          extraData={filter}
          keyExtractor={(order) => String(order.id)}
          estimatedItemSize={185}
          refreshing={history.query.isRefetching}
          onRefresh={() => void history.refresh()}
          contentContainerStyle={{ padding: 16, paddingBottom: 120 }}
          onEndReached={history.loadMore}
          onEndReachedThreshold={0.2}
          ListEmptyComponent={
            <Text>
              {history.isLoading
                ? "Đang tải…"
                : history.error
                  ? "Chưa tải được lịch sử."
                  : "Không có đơn phù hợp."}
            </Text>
          }
          ListFooterComponent={
            history.query.hasNextPage ? (
              <Button
                disabled={history.query.isFetching}
                onPress={history.loadMore}
              >
                {history.query.isFetchingNextPage
                  ? "Đang tải…"
                  : "Tải thêm đơn"}
              </Button>
            ) : null
          }
          renderItem={({ item: order }) => (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Chi tiết đơn ${order.id}`}
              onPress={() => setSelected(order.id)}
              style={{ ...panel, marginBottom: 12 }}
            >
              <Text style={{ fontSize: 18, fontWeight: "700" }}>
                #{order.id} · {order.orderStatus}
              </Text>
              <Text>{vietnamDateTime(order.createdAt)}</Text>
              <Text>{order.customer.name}</Text>
              <Text>
                {order.paymentMethod} · {order.paymentStatus} ·{" "}
                {formatVnd(order.totalAmount)}
              </Text>
              <Text>
                Quán thực nhận:{" "}
                {order.restaurantNetEarning === null ||
                order.restaurantNetEarning === undefined
                  ? "Chờ đối soát"
                  : formatVnd(order.restaurantNetEarning)}
              </Text>
            </Pressable>
          )}
        />
      </View>
      <RestaurantBottomNav />
      <OrderDetailDrawer
        key={selected}
        order={selectedOrder}
        readOnly
        stale={Boolean(history.detail.error)}
        loading={history.detail.isFetching}
        onClose={() => setSelected(undefined)}
        onAccept={() => {}}
        onReject={() => {}}
        onFinish={() => {}}
        formatVnd={formatVnd}
      />
    </SafeAreaView>
  );
}
