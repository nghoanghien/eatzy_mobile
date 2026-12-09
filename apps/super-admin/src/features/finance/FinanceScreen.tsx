import React, { useCallback, useMemo, useState } from "react";
import { walletApi } from "@repo/api";
import { useItemSheet } from "@repo/app-ui";
import type { WalletTransactionResponse } from "@repo/types";
import { Download, Wallet } from "@repo/ui";
import { type FilterGroup, ListPage, type TableOptions, useFilters } from "@repo/app-ui/kit";
import { useAdminList, type ListParams } from "@/hooks/useAdminList";
import { TRANSACTION_OPTIONS } from "@/shared/labels";
import { all, contains, either, oneOf } from "@/shared/query";
import { ExportSheet } from "./ExportSheet";
import { TransactionCard, TransactionShimmer } from "./TransactionCard";
import { TransactionDetails } from "./TransactionDetails";
import { TYPE_OPTIONS } from "./transaction";
import { TRANSACTION_COLUMNS } from "./transactionTable";

const GROUPS: FilterGroup[] = [
  { id: "status", label: "Status", options: TRANSACTION_OPTIONS },
  { id: "type", label: "Type", options: TYPE_OPTIONS },
];

const SORTS = [
  { value: "createdAt", label: "Time" },
  { value: "amount", label: "Amount" },
  { value: "balanceAfter", label: "Balance" },
  { value: "id", label: "Transaction ID" },
];

const load = (params: ListParams) => walletApi.getAllTransactions(params);

const EXPORT = { id: 0 } as const;

export function FinanceScreen() {
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("createdAt,desc");
  const filters = useFilters(GROUPS);
  // The server looks for a text in the description and the type only
  const wanted = search.trim();
  const isNumber = /^\d+$/.test(wanted);
  const query = {
    sort,
    search: isNumber ? undefined : wanted || undefined,
    filter: all([
      isNumber ? either([`id:${wanted}`, contains(["description"], wanted)]) : "",
      oneOf("status", filters.values.status),
      oneOf("transactionType", filters.values.type),
    ]),
  };
  const list = useAdminList("admin-transactions", load, { size: 15, ...query });
  const details = useItemSheet<WalletTransactionResponse>(list.rows[0], 5500);
  const exporting = useItemSheet<{ id: 0 }>(EXPORT, 2000, { isKeyed: true });

  const { open } = details;
  const renderItem = useCallback(
    (row: WalletTransactionResponse) => <TransactionCard row={row} onPress={open} />,
    [open],
  );
  const table = useMemo<TableOptions<WalletTransactionResponse>>(
    () => ({ columns: TRANSACTION_COLUMNS, onPress: open }),
    [open],
  );

  return (
    <>
      <ListPage
        title="Finance"
        noun="transaction"
        icon={Wallet}
        isFlat
        shimmer={<TransactionShimmer />}
        list={list}
        renderItem={renderItem}
        search={search}
        onSearch={setSearch}
        searchPlaceholder="Search ID, type or description"
        filters={filters}
        table={table}
        sort={{ fields: SORTS, value: sort, onChange: setSort }}
        actions={[{ icon: Download, label: "Export CSV", onPress: () => exporting.open(EXPORT), isMain: true }]}
      />
      <TransactionDetails sheet={details} row={details.item} />
      {exporting.isPrepared || exporting.isInUse ? (
        <ExportSheet key={exporting.session} sheet={exporting} query={query} />
      ) : null}
    </>
  );
}
