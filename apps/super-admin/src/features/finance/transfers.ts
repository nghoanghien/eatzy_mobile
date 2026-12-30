import { keepPreviousData, queryOptions } from "@tanstack/react-query";
import { bankTransferApi } from "@repo/api";
import type { IncomingTransfer, IncomingTransferStatus } from "@repo/types";
import type { Label } from "@repo/app-ui/kit";

export type TransferTab = "NEEDS_REVIEW" | "UNMATCHED" | "ALL";

const PAGE_SIZE = 20;
/** The longest that the server keeps. */
const NOTE_MOST = 255;

/** Pages from 0, as the pager counts. */
export const transfersQuery = (tab: TransferTab, page: number) =>
  queryOptions({
    queryKey: ["admin-transfers", tab, page],
    queryFn: () =>
      bankTransferApi.listTransfers({ status: tab === "ALL" ? undefined : tab, page: page + 1, size: PAGE_SIZE }),
    placeholderData: keepPreviousData,
    staleTime: 30_000,
  });

const LABELS: Record<IncomingTransferStatus, Label> = {
  MATCHED: { label: "Booked", tone: "green" },
  REFUNDED: { label: "Refunded to wallet", tone: "blue" },
  NEEDS_REVIEW: { label: "To check", tone: "amber" },
  UNMATCHED: { label: "Unknown", tone: "red" },
  RESOLVED: { label: "Settled", tone: "gray" },
};

/** A state that is new to the app is shown as it came. */
export const transferStatus = (status: IncomingTransferStatus): Label =>
  LABELS[status] ?? { label: status, tone: "gray" };

export const isOpen = ({ status }: IncomingTransfer) => status === "NEEDS_REVIEW" || status === "UNMATCHED";

/** Only what came for an order or a top-up has a customer whose wallet it can go to. */
export const canCredit = (transfer: IncomingTransfer) =>
  isOpen(transfer) && (transfer.orderId !== null || transfer.topUpId !== null);

export const purposeOf = ({ orderId, topUpId }: IncomingTransfer) =>
  orderId !== null ? `Order #${orderId}` : topUpId !== null ? `Wallet top-up #${topUpId}` : "Unknown";

/** The reason stays readable after it was settled, with what was done. */
export const settledNote = ({ note }: IncomingTransfer, toWallet: boolean) => {
  const done = toWallet ? "Added to the wallet" : "Sent back outside Eatzy";
  const reason = note?.slice(0, NOTE_MOST - done.length - 3);
  return reason ? `${reason} · ${done}` : done;
};
