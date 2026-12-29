import React, { useEffect, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { sileo } from "@repo/app-ui";
import { TopUpSheet, type TopUpSheetHandle } from "@repo/app-ui/transfer";
import { ManageWallet } from "@repo/app-ui/wallet";
import { useCustomerWalletTransactions } from "../../hooks/useCustomerWalletTransactions";

interface WalletManageViewProps {
  onBack: () => void;
  defaultType: "TOPUP" | "WITHDRAW";
  isPanel?: boolean;
}

/** Full-screen amount keypad for top-up / withdraw with dynamic quick-amount chips. A top-up is paid by bank transfer. */
export default function WalletManageView({ onBack, defaultType, isPanel }: WalletManageViewProps) {
  const { wallet, refresh } = useCustomerWalletTransactions();
  const client = useQueryClient();
  const topUp = useRef<TopUpSheetHandle>(null);
  useEffect(() => topUp.current?.prepare(), []);
  return (
    <>
      <ManageWallet
        balance={wallet?.balance ?? 0}
        start={defaultType === "TOPUP" ? "in" : "out"}
        onBack={onBack}
        isPanel={isPanel}
        onRefresh={refresh}
        onContinue={(way, amount) => {
          if (way === "in") topUp.current?.open(amount);
          else
            sileo.info({
              title: "Withdrawals are not open yet",
              description: "Nothing was taken from your wallet.",
            });
        }}
      />
      <TopUpSheet
        ref={topUp}
        returnTo="eatzy-customer://profile"
        onPaid={() => void client.invalidateQueries({ queryKey: ["customer", "wallet"] })}
        onDone={onBack}
      />
    </>
  );
}
