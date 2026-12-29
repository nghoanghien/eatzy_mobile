import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { bankTransferApi } from "@repo/api";
import { useTransferState } from "@repo/app-ui/transfer";
import { CURRENT_KEY } from "@/features/orders/hooks/useCurrentOrders";

/** What the customer has to pay for an order. The orders are looked at again once that is over. */
export function useBankTransfer(orderId: number | undefined, isOpen: boolean) {
  const client = useQueryClient();
  const payment = useTransferState(
    ["payment", "transfer", orderId],
    async () => (await bankTransferApi.getByOrder(orderId!)).data,
    isOpen && !!orderId,
  );
  const status = payment?.status;
  useEffect(() => {
    if (status && status !== "WAITING_PAYMENT") void client.invalidateQueries({ queryKey: CURRENT_KEY });
  }, [client, status]);
  return payment;
}
