import React, { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Image } from "expo-image";
import { bankTransferApi } from "@repo/api";
import type { TopUp } from "@repo/types";
import { useOverlayState } from "@repo/ui";
import { useBackHandler } from "../chat/useBackHandler";
import { AppModal } from "../ui/AppModal";
import { OnSheetAway } from "../ui/SheetAway";
import { FILLED_IN_APPS } from "./banks";
import { TransferHeader } from "./TransferHeader";
import { TransferNote, TransferPanel, type TransferWords } from "./TransferPanel";
import { useTransferState } from "./useTransferState";

export interface TopUpSheetHandle {
  open: (amount: number) => void;
  /** While the amount is typed: the logos of the banks take a while. */
  prepare: () => void;
}

interface TopUpSheetProps {
  /** Link of this app to the wallet, for the way back from the bank. */
  returnTo: string;
  /** The money is in the wallet: time to look at the balance again. */
  onPaid: () => void;
  /** The sheet leaves after that. */
  onDone?: () => void;
}

const WORDS: TransferWords = {
  wrongAmount:
    "We got a transfer for this top-up, but not of the right amount. Our team will look at it and put the money into your Eatzy wallet. You do not need to pay again.",
  late: "The time is up, so please do not pay with this code any more. If you have paid already, the money still goes to your Eatzy wallet.",
  paid: (amount) => `We got your ${amount}. It is in your Eatzy wallet now.`,
};
const keyOf = (id: number | undefined) => ["payment", "top-up", id] as const;

function problemOf(error: unknown): string {
  const status = (error as { response?: { status?: number } }).response?.status;
  if (status === 503) return "Top-ups by bank transfer are not open right now. Please try again later.";
  if (status === 429)
    return "You have too many top-ups that are not paid yet. Please pay one of them, or wait a while.";
  return "Check your connection and try again. Nothing was charged.";
}

/** The QR code that puts money into the own wallet, the same for everybody who has one. */
function TopUpSheet({ returnTo, onPaid, onDone }: TopUpSheetProps, ref: React.Ref<TopUpSheetHandle>) {
  const { name, isOpen, setIsOpen } = useOverlayState();
  const client = useQueryClient();
  const start = useMutation({
    mutationFn: async (amount: number): Promise<TopUp> => {
      const { data } = await bankTransferApi.startTopUp(amount);
      if (!data) throw new Error("The answer holds no top-up");
      client.setQueryData(keyOf(data.id), data);
      return data;
    },
    meta: { skipGlobalError: true },
  });
  const { mutate, reset, variables: amount } = start;
  const id = start.data?.id;
  const close = useCallback(() => setIsOpen(false), [setIsOpen]);
  useBackHandler(isOpen, close);
  useImperativeHandle(ref, () => ({
    prepare: () => void Image.prefetch(FILLED_IN_APPS.map(({ logo }) => logo)).catch(() => false),
    open: (wanted) => {
      mutate(wanted);
      setIsOpen(true);
    },
  }));
  const topUp = useTransferState(
    keyOf(id),
    async () => (await bankTransferApi.getTopUp(id!)).data,
    isOpen && id !== undefined,
  );

  const isPaid = topUp?.status === "PAID";
  const paid = useRef(onPaid);
  paid.current = onPaid;
  useEffect(() => {
    if (isPaid) paid.current();
  }, [isPaid]);

  // Another code starts from the beginning
  const [round, setRound] = useState(0);
  const again = () => {
    setRound((n) => n + 1);
    if (amount !== undefined) mutate(amount);
  };

  return (
    <AppModal visible={isOpen} name={name} onClose={close} height="92%" maxWidth={520} isBlurred>
      <OnSheetAway onAway={reset} />
      <TransferHeader
        title="Top up by bank transfer"
        subtitle="Into your Eatzy wallet"
        closeLabel="Close the top-up"
        onClose={close}
      />
      {start.isError ? (
        <TransferNote
          title="This did not work"
          text={problemOf(start.error)}
          buttonText="Try again"
          onButtonPress={again}
        />
      ) : (
        <TransferPanel
          key={round}
          payment={topUp}
          words={WORDS}
          pictureName={`eatzy-top-up-${id ?? 0}`}
          returnTo={returnTo}
          onDone={() => {
            close();
            onDone?.();
          }}
          over={
            <TransferNote
              title="The time is up"
              text="Please do not pay with the last code any more. If you have paid already, the money still goes to your Eatzy wallet."
              buttonText="Get a new code"
              onButtonPress={again}
            />
          }
        />
      )}
    </AppModal>
  );
}

export default forwardRef(TopUpSheet);
