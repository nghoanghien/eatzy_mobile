import React from "react";
import { Text } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { bankTransferApi, orderApi } from "@repo/api";
import type { IncomingTransfer } from "@repo/types";
import {
  CircleAlert,
  Clock,
  FileText,
  Info,
  Phone,
  ShoppingBag,
  Undo2,
  useSwipeConfirmation,
  User,
  Wallet,
} from "@repo/ui";
import { Button, Card, dateTimeOf, Filled, InfoRow, Note, Pill, SheetBody, vnd } from "@repo/app-ui/kit";
import { useAdminMutation } from "@/hooks/useAdminMutation";
import { canCredit, isOpen, purposeOf, settledNote, transferStatus } from "./transfers";

interface TransferDetailsProps {
  transfer: IncomingTransfer;
  onDone: () => void;
}

/** One transfer, and the two ways to settle what could not be booked. */
export function TransferDetails({ transfer, onDone }: TransferDetailsProps) {
  const { id, amount, content, note, orderId, referenceCode, status, transferredAt, receivedAt } = transfer;
  const { confirm } = useSwipeConfirmation();
  const order = useQuery({
    queryKey: ["admin-order", orderId],
    queryFn: async () => (await orderApi.getOrderById(orderId!)).data ?? null,
    enabled: orderId !== null,
  });
  const customer = order.data?.customer;
  const { run: settle, isPending } = useAdminMutation(
    (toWallet: boolean) => bankTransferApi.settleTransfer(id, { toWallet, note: settledNote(transfer, toWallet) }),
    {
      refreshes: ["admin-transfers", "admin-transactions", "admin-wallet"],
      success: { title: "Transfer settled", description: vnd(amount) },
    },
  );
  const ask = (toWallet: boolean) =>
    confirm({
      title: toWallet ? "Add it to the wallet?" : "Did you send it back?",
      description: toWallet
        ? `${vnd(amount)} goes into the Eatzy wallet of ${customer?.name ?? "the customer"}. This cannot be undone.`
        : `Only if you have sent ${vnd(amount)} back from the bank yourself. Eatzy moves no money here.`,
      confirmText: toWallet ? "Slide to add" : "Slide to confirm",
      type: toWallet ? "success" : "warning",
      onConfirm: async () => {
        if (await settle(toWallet)) onDone();
      },
    });

  return (
    <SheetBody
      footer={
        isOpen(transfer) ? (
          <>
            <Button label="Sent back" icon={Undo2} look="plain" disabled={isPending} onPress={() => ask(false)} />
            {canCredit(transfer) ? (
              <Button label="Add to wallet" icon={Wallet} isLoading={isPending} onPress={() => ask(true)} />
            ) : null}
          </>
        ) : null
      }
    >
      <Filled contentKey={id}>
        <Card title="Transfer" icon={Wallet} aside={<Pill {...transferStatus(status)} />}>
          <Text className="mb-2 font-anton text-[32px] font-bold leading-[46px] text-[#1A1A1A]">{vnd(amount)}</Text>
          {note ? <InfoRow icon={CircleAlert} label="What happened" value={note} /> : null}
          <InfoRow icon={FileText} label="Written on it" value={content ?? ""} canCopy />
          <InfoRow icon={Info} label="Bank reference" value={referenceCode ?? ""} canCopy />
          <InfoRow icon={Clock} label="Came in" value={dateTimeOf(transferredAt ?? receivedAt)} />
        </Card>
        <Card title="What for" icon={ShoppingBag}>
          <InfoRow icon={ShoppingBag} label="For" value={purposeOf(transfer)} />
          {order.data ? <InfoRow icon={Wallet} label="Order total" value={vnd(order.data.totalAmount)} /> : null}
          {customer ? <InfoRow icon={User} label="Customer" value={customer.name} /> : null}
          {customer?.phoneNumber ? (
            <InfoRow icon={Phone} label="Customer phone" value={customer.phoneNumber} canCopy />
          ) : null}
        </Card>
        {isOpen(transfer) && !canCredit(transfer) ? (
          <Note icon={Info}>
            Nobody knows whose money this is, so it cannot go to a wallet. Find the sender in your bank app, send it
            back and mark it here.
          </Note>
        ) : null}
      </Filled>
    </SheetBody>
  );
}
