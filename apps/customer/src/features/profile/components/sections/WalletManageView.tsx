import React from "react";
import { sileo } from "@repo/app-ui";
import { ManageWallet } from "@repo/app-ui/wallet";
import { formatVnd } from "@repo/lib";
import { useCustomerWalletTransactions } from "../../hooks/useCustomerWalletTransactions";

interface WalletManageViewProps {
  onBack: () => void;
  defaultType: "TOPUP" | "WITHDRAW";
  isPanel?: boolean;
}

/** Full-screen amount keypad for top-up / withdraw with dynamic quick-amount chips. */
export default function WalletManageView({ onBack, defaultType, isPanel }: WalletManageViewProps) {
  const { wallet, refresh } = useCustomerWalletTransactions();
  return (
    <ManageWallet
      balance={wallet?.balance ?? 0}
      start={defaultType === "TOPUP" ? "in" : "out"}
      onBack={onBack}
      isPanel={isPanel}
      onRefresh={refresh}
      onContinue={(way, amount) =>
        sileo.info({
          title: way === "in" ? "Top Up" : "Withdraw",
          description: `${formatVnd(amount)} — payment gateway will open here.`,
        })
      }
    />
  );
}
