import React from "react";
import { View } from "react-native";
import { Lines, Pill, dateOf, referenceOf, signedVnd, timeOf, vnd, type TableColumn } from "@repo/app-ui/kit";
import { getWalletTransactionTitle } from "@repo/types";
import type { LedgerEntry } from "@/services/restaurant-api/wallet";
import { LedgerIcon, STATES } from "./LedgerRow";
import { isIncoming } from "./ledger";

/** For a tablet. */
export const ledgerColumns = (isHidden: boolean): TableColumn<LedgerEntry>[] => [
  {
    id: "transaction",
    label: "Transaction",
    flex: 2.4,
    shape: "who",
    cell: (row) => (
      <View className="flex-row items-center gap-3">
        <LedgerIcon row={row} />
        <View className="min-w-0 flex-1">
          <Lines title={getWalletTransactionTitle(row)} note={referenceOf(row.id)} />
        </View>
      </View>
    ),
  },
  {
    id: "source",
    label: "Paid with",
    flex: 1.3,
    isExtra: true,
    cell: ({ transactionType, order }) => (
      <Lines
        title={transactionType.includes("VNPAY") ? "VNPay" : "Store wallet"}
        note={order ? `Order #${order.id}` : undefined}
      />
    ),
  },
  {
    id: "time",
    label: "Time",
    flex: 1.15,
    cell: ({ createdAt }) => <Lines title={dateOf(createdAt)} note={timeOf(createdAt)} />,
  },
  {
    id: "amount",
    label: "Amount",
    flex: 1.3,
    align: "right",
    cell: (row) => (
      <Lines align="right" title={signedVnd(row.amount)} look={isIncoming(row) ? "text-lime-600" : "text-[#1A1A1A]"} />
    ),
  },
  {
    id: "balance",
    label: "Balance after",
    flex: 1.3,
    align: "right",
    cell: ({ balanceAfter }) => (
      <Lines align="right" title={isHidden ? "••••••" : vnd(balanceAfter)} look="text-gray-500" />
    ),
  },
  {
    id: "status",
    label: "Status",
    flex: 1.1,
    shape: "pill",
    cell: ({ status }) => <Pill label={STATES[status]?.label ?? status} tone={STATES[status]?.pill ?? "gray"} />,
  },
];
