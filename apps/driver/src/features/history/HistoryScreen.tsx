import React, { useCallback, useMemo, useState } from "react";
import { orderApi } from "@repo/api";
import { useItemSheet } from "@repo/app-ui";
import { ListPage, Sheet, dateTimeOf, useFilters, usePagedList, type FilterGroup } from "@repo/app-ui/kit";
import type { OrderResponse } from "@repo/types";
import { History } from "@repo/ui";
import { useCommissionRate } from "@/features/orders/useCommissionRate";
import { HistoryRow, HistoryRowShimmer } from "./HistoryRow";
import { TripReport } from "./TripReport";
import { endOf, historyQuestion, type HistoryStatus } from "./history";

const FILTERS: FilterGroup[] = [
  {
    id: "status",
    label: "Order status",
    kind: "one",
    options: [
      { value: "DELIVERED", label: "Delivered" },
      { value: "CANCELLED", label: "Cancelled" },
    ],
  },
];

export function HistoryScreen() {
  const [search, setSearch] = useState("");
  const filters = useFilters(FILTERS);
  const status = (filters.values.status?.[0] ?? "ALL") as HistoryStatus;
  const filter = useMemo(() => historyQuestion(status, search), [status, search]);
  const list = usePagedList(
    "driver-history",
    ({ page, size, sort, filter }) => orderApi.getMyDriverOrders({ page, size, sort, filter }),
    {
      size: 15,
      sort: "createdAt,desc",
      filter,
    },
  );
  const commissionRate = useCommissionRate();
  const details = useItemSheet<OrderResponse>(list.rows[0], 4000);
  const { open, item } = details;
  const renderItem = useCallback(
    (order: OrderResponse) => <HistoryRow order={order} commissionRate={commissionRate} onPress={open} />,
    [commissionRate, open],
  );

  return (
    <>
      <ListPage
        title="Orders history"
        noun="order"
        icon={History}
        shimmer={<HistoryRowShimmer />}
        shimmerCount={5}
        list={list}
        renderItem={renderItem}
        search={search}
        onSearch={setSearch}
        searchPlaceholder="Search store or address"
        filters={filters}
      />
      {item ? (
        <Sheet
          sheet={details}
          title="Order details"
          subtitle={`Order ID: #${item.id} · ${dateTimeOf(endOf(item))}`}
          height="88%"
        >
          <TripReport order={item} />
        </Sheet>
      ) : null}
    </>
  );
}
