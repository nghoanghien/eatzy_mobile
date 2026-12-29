import React, { forwardRef, useCallback, useImperativeHandle, useState } from "react";
import { AppModal, OnSheetAway } from "@repo/app-ui";
import { TransferHeader, TransferNote, TransferPanel, type TransferWords } from "@repo/app-ui/transfer";
import type { OrderResponse } from "@repo/types";
import { useOverlayState } from "@repo/ui";
import { useMobileBackHandler } from "@/hooks/useMobileBackHandler";
import { useBankTransfer } from "./useBankTransfer";

export interface TransferSheetHandle {
  open: (order: OrderResponse) => void;
}

const WORDS: TransferWords = {
  wrongAmount:
    "We got a transfer for this order, but not of the right amount. Our team will look at it and give the money back to your Eatzy wallet. To get your order, please pay the whole amount below.",
  late: "The time is up, so please do not pay any more. If you have paid already, the money goes to your order or to your Eatzy wallet.",
  paid: (amount) => `We got your ${amount}. Your order is on its way to the store.`,
};

/** The QR code of an order. */
function TransferSheet({ isPrepared }: { isPrepared: boolean }, ref: React.Ref<TransferSheetHandle>) {
  const { name, isOpen, setIsOpen } = useOverlayState();
  const [order, setOrder] = useState<OrderResponse | null>(null);
  const close = useCallback(() => setIsOpen(false), [setIsOpen]);
  useMobileBackHandler(isOpen, close);
  useImperativeHandle(ref, () => ({
    open: (next) => {
      setOrder(next);
      setIsOpen(true);
    },
  }));
  const payment = useBankTransfer(order?.id, isOpen);

  return (
    <AppModal
      visible={isOpen}
      name={name}
      onClose={close}
      keepMounted={isPrepared}
      height="92%"
      maxWidth={520}
      isBlurred
    >
      {/* The next order starts from the beginning */}
      <OnSheetAway onAway={() => setOrder(null)} />
      <TransferHeader
        title="Pay by bank transfer"
        subtitle={order ? `Order #${order.id} · ${order.restaurant?.name ?? ""}` : " "}
        closeLabel="Pay later"
        onClose={close}
      />
      {order ? (
        <TransferPanel
          key={order.id}
          payment={payment}
          words={WORDS}
          pictureName={`eatzy-order-${order.id}`}
          returnTo={`eatzy-customer://home?order=${order.id}`}
          onDone={close}
          over={
            <TransferNote
              title="This order is over"
              text="Please do not pay any more. If you have paid already, the money goes to your Eatzy wallet."
              buttonText="Close"
              onButtonPress={close}
            />
          }
        />
      ) : null}
    </AppModal>
  );
}

export default forwardRef(TransferSheet);
