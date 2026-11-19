import React, { useCallback, useState } from "react";
import { walletApi } from "@repo/api";
import { useItemSheet } from "@repo/app-ui";
import type { WalletTransactionResponse } from "@repo/types";
import { Download, Wallet } from "@repo/ui";
import { ListPage } from "@/components/ListPage";
import { useAdminList, type ListParams } from "@/hooks/useAdminList";
import { useFilters, type FilterGroup } from "@/hooks/useFilters";
import { TRANSACTION_OPTIONS } from "@/shared/labels";
import { all, oneOf } from "@/shared/query";
import { ExportSheet } from "./ExportSheet";
import { TransactionCard, TransactionShimmer } from "./TransactionCard";
import { TransactionDetails } from "./TransactionDetails";
import { TYPE_OPTIONS } from "./transaction";

const GROUPS: FilterGroup[] = [
  { id: "status", label: "Trạng thái", options: TRANSACTION_OPTIONS },
  { id: "type", label: "Loại giao dịch", options: TYPE_OPTIONS },
];

const SORTS = [
  { value: "createdAt", label: "Thời gian" },
  { value: "amount", label: "Số tiền" },
  { value: "balanceAfter", label: "Số dư" },
  { value: "id", label: "Mã giao dịch" },
];

const load = (params: ListParams) => walletApi.getAllTransactions(params);

export function FinanceScreen() {
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("createdAt,desc");
  const filters = useFilters(GROUPS);
  const query = {
    sort,
    search: search || undefined,
    filter: all([oneOf("status", filters.values.status), oneOf("transactionType", filters.values.type)]),
  };
  const list = useAdminList("admin-transactions", load, { size: 15, ...query });
  const details = useItemSheet<WalletTransactionResponse>(list.rows[0], 5500);
  const exporting = useItemSheet<{ id: 0 }>(null, 0);

  const { open } = details;
  const renderItem = useCallback(
    (row: WalletTransactionResponse) => <TransactionCard row={row} onPress={open} />,
    [open],
  );

  return (
    <>
      <ListPage
        title="Tài chính"
        noun="giao dịch"
        icon={Wallet}
        isFlat
        shimmer={<TransactionShimmer />}
        list={list}
        renderItem={renderItem}
        search={search}
        onSearch={setSearch}
        searchPlaceholder="Tìm mã, chủ ví, nội dung"
        filters={filters}
        sort={{ fields: SORTS, value: sort, onChange: setSort }}
        actions={[{ icon: Download, label: "Xuất CSV", onPress: () => exporting.open({ id: 0 }), isMain: true }]}
      />
      <TransactionDetails sheet={details} row={details.item} />
      {exporting.isInUse ? <ExportSheet key={exporting.session} sheet={exporting} query={query} /> : null}
    </>
  );
}
