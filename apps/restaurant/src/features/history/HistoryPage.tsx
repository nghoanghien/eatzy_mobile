import React, { useCallback, useMemo, useState } from "react";
import { View } from "react-native";
import { ItemSheet, SlidePage, useBackHandler, useIdleReady, useItemSheetHandle, useSlidePages } from "@repo/app-ui";
import {
  ListPage,
  dateOf,
  describeEnds,
  endsOf,
  timeOf,
  useFilters,
  useNavStore,
  type FilterGroup,
  type FilterValues,
  type TableOptions,
} from "@repo/app-ui/kit";
import { BarChart3, FileText } from "@repo/ui";
import { useStoreAccess } from "@/features/auth/hooks/useStoreAccess";
import { OrderRow, OrderRowShimmer, cancelledRibbon } from "@/features/orders/components/OrderRow";
import type { RestaurantOrder } from "@/features/orders/types/order.types";
import { mapOrderResponseToRestaurantOrder } from "@/features/orders/utils/order.mappers";
import { restaurantApi } from "@/services/restaurant-api";
import { useStoreList } from "@/shared/useStoreList";
import { emptyHistoryFilters, historyFilter } from "./history";
import { EarningsPage } from "./EarningsPage";
import { HistoryDetails } from "./HistoryDetails";
import { HISTORY_COLUMNS } from "./historyTable";

const FILTERS: FilterGroup[] = [
  { id: "days", label: "Time", kind: "days", describe: describeEnds(dateOf) },
  {
    id: "status",
    label: "Order status",
    kind: "one",
    options: [
      { value: "DELIVERED", label: "Delivered" },
      { value: "CANCELLED", label: "Cancelled" },
      { value: "REJECTED", label: "Rejected" },
    ],
  },
  {
    id: "payment",
    label: "Payment method",
    kind: "one",
    options: [
      { value: "COD", label: "Cash on delivery" },
      { value: "VNPAY", label: "VNPay" },
      { value: "SEPAY", label: "Bank transfer" },
      { value: "WALLET", label: "Eatzy Wallet" },
    ],
  },
  {
    id: "paymentStatus",
    label: "Payment status",
    kind: "one",
    options: [
      { value: "PAID", label: "Paid" },
      { value: "PENDING", label: "Outstanding" },
      { value: "REFUNDED", label: "Refunded" },
    ],
  },
];

/** The others are still on their way. */
const DONE = "(orderStatus:'DELIVERED' or orderStatus:'CANCELLED' or orderStatus:'REJECTED')";

function questionOf(values: FilterValues, search: string) {
  let [from, to] = endsOf(values.days?.[0]);
  if (from && to && from > to) [from, to] = [to, from];
  const status = values.status?.[0] ?? "";
  // A quote would end the text inside the filter
  const wanted = search.replace(/['\\*]/g, "").trim();
  return [
    status ? "" : DONE,
    historyFilter({
      ...emptyHistoryFilters(),
      from,
      to,
      status,
      payment: values.payment?.[0] ?? "",
      paymentStatus: values.paymentStatus?.[0] ?? "",
    }),
    wanted && `(id ~ '${wanted}' or customerNameSnapshot ~~ '${wanted}')`,
  ]
    .filter(Boolean)
    .join(" and ");
}

const PAGES = ["earnings"] as const;

export const isDone = (order: RestaurantOrder) => order.rawOrderStatus === "DELIVERED";

export function HistoryPage() {
  const [search, setSearch] = useState("");
  const filters = useFilters(FILTERS);
  const filter = useMemo(() => questionOf(filters.values, search), [filters.values, search]);
  const list = useStoreList("history", filter, async (page, signal) => {
    const { result, meta } = await restaurantApi.orders.list({ ...page, filter, sort: "createdAt,desc" }, signal);
    return { result: result.map(mapOrderResponseToRestaurantOrder), meta };
  });
  const { handle: details, open } = useItemSheetHandle<RestaurantOrder>();
  const renderItem = useCallback(
    (order: RestaurantOrder) => (
      <OrderRow
        order={order}
        onPress={open}
        figure={
          isDone(order)
            ? { label: "Net earnings", value: order.restaurantNetEarning }
            : { label: "Total", value: order.total, isMuted: true }
        }
        note={`${order.paymentMethod ?? ""} · ${timeOf(order.createdAt)} · ${dateOf(order.createdAt).slice(0, 5)}`}
        ribbon={isDone(order) ? null : cancelledRibbon}
      />
    ),
    [open],
  );
  const table = useMemo<TableOptions<RestaurantOrder>>(() => ({ columns: HISTORY_COLUMNS, onPress: open }), [open]);

  // Money is not for everybody at the store
  const hasEarnings = useStoreAccess().may("VIEW_INSIGHTS");
  const [isEarnings, setIsEarnings] = useState(false);
  const isPrepared = useIdleReady(1200);
  const { open: slideTo, awayOf } = useSlidePages(PAGES);
  const showEarnings = (isOpen: boolean) => {
    slideTo(isOpen ? PAGES : []);
    // The bar leaves together with the page that comes in
    requestAnimationFrame(() => {
      useNavStore.getState().setNavVisible(!isOpen);
      setIsEarnings(isOpen);
    });
  };
  useBackHandler(isEarnings, () => showEarnings(false));

  return (
    <View className="flex-1 overflow-hidden">
      <View collapsable={false} className="flex-1">
        <ListPage
          title="Order history"
          noun="order"
          icon={FileText}
          shimmer={<OrderRowShimmer />}
          list={list}
          renderItem={renderItem}
          search={search}
          onSearch={setSearch}
          searchPlaceholder="Search ID or customer"
          filters={filters}
          table={table}
          actions={
            hasEarnings
              ? [{ icon: BarChart3, label: "Earnings", text: "Earnings", onPress: () => showEarnings(true) }]
              : undefined
          }
        />
      </View>
      {hasEarnings ? (
        <SlidePage away={awayOf("earnings")} isOpen={isEarnings} isPrepared={isPrepared}>
          <EarningsPage onBack={() => showEarnings(false)} />
        </SlidePage>
      ) : null}
      <ItemSheet handle={details} first={list.rows[0]} delay={4000}>
        {(sheet) => <HistoryDetails sheet={sheet} order={sheet.item} />}
      </ItemSheet>
    </View>
  );
}
