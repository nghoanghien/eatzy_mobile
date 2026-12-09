import React from "react";
import type { WalletTransactionResponse } from "@repo/types";
import { Lines, Pill, dateOf, referenceOf, signedVnd, timeOf, vnd, type TableColumn } from "@repo/app-ui/kit";
import { transactionStatus } from "@/shared/labels";
import { isIncoming, ownerOf, signedAmountOf, typeOf } from "./transaction";

/** For a tablet. */
export const TRANSACTION_COLUMNS: TableColumn<WalletTransactionResponse>[] = [
  {
    id: "transaction",
    label: "Transaction",
    flex: 1.7,
    sort: "id",
    cell: ({ id, transactionType }) => <Lines title={typeOf(transactionType)} note={referenceOf(id)} />,
  },
  {
    id: "owner",
    label: "Wallet of",
    flex: 1.5,
    cell: (row) => <Lines title={ownerOf(row)} note={row.order ? `Order #${row.order.id}` : "No order"} />,
  },
  {
    id: "amount",
    label: "Amount",
    flex: 1.3,
    align: "right",
    sort: "amount",
    cell: (row) => (
      <Lines
        align="right"
        title={signedVnd(signedAmountOf(row))}
        look={isIncoming(row) ? "text-lime-600" : "text-[#1A1A1A]"}
      />
    ),
  },
  {
    id: "balance",
    label: "Balance after",
    flex: 1.3,
    align: "right",
    sort: "balanceAfter",
    cell: ({ balanceAfter }) => <Lines align="right" title={vnd(balanceAfter)} look="text-gray-500" />,
  },
  {
    id: "time",
    label: "Time",
    flex: 1.1,
    sort: "createdAt",
    cell: ({ createdAt }) => <Lines title={dateOf(createdAt)} note={timeOf(createdAt)} />,
  },
  {
    id: "status",
    label: "Status",
    flex: 1.15,
    shape: "pill",
    cell: ({ status }) => <Pill {...transactionStatus(status)} />,
  },
];
