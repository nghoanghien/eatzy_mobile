import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { ShimmerBox } from "@repo/app-ui";
import { dateTimeOf, signedVnd, vnd, type Tone } from "@repo/app-ui/kit";
import { Ban, Clock, HandCoins, Pressable, Receipt, RefreshCw, Wallet, type LucideIcon } from "@repo/ui";
import { getWalletTransactionTitle } from "@repo/types";
import type { LedgerEntry } from "@/services/restaurant-api/wallet";
import { isIncoming } from "./ledger";

export const STATES: Record<string, { label: string; tone: string; pill: Tone }> = {
  SUCCESS: { label: "Success", tone: "text-lime-500", pill: "green" },
  PENDING: { label: "Processing", tone: "text-amber-500", pill: "amber" },
  FAILED: { label: "Failed", tone: "text-red-500", pill: "red" },
};

const iconOf = ({ status, transactionType, order }: LedgerEntry): LucideIcon =>
  status === "FAILED"
    ? Ban
    : status === "PENDING"
      ? Clock
      : transactionType === "REFUND"
        ? HandCoins
        : order
          ? Receipt
          : RefreshCw;

interface LedgerRowProps {
  row: LedgerEntry;
  isHidden: boolean;
  onPress: (row: LedgerEntry) => void;
}

export function LedgerIcon({ row }: { row: LedgerEntry }) {
  const Icon = iconOf(row);
  return (
    <View
      className="h-10 w-10 items-center justify-center rounded-2xl border border-slate-100 bg-white"
      style={styles.icon}
    >
      <Icon size={20} color={isIncoming(row) ? "#65A30D" : "#475569"} />
    </View>
  );
}

/** One movement of the wallet. */
export const LedgerRow = React.memo(function LedgerRow({ row, isHidden, onPress }: LedgerRowProps) {
  const state = STATES[row.status] ?? { label: row.status, tone: "text-gray-500" };
  return (
    <Pressable
      onPress={() => onPress(row)}
      accessibilityRole="button"
      accessibilityLabel={`${getWalletTransactionTitle(row)}, ${signedVnd(row.amount)}`}
      className="flex-row items-center gap-3 rounded-[24px] px-1 py-3.5 active:scale-[0.98]"
    >
      <LedgerIcon row={row} />
      <View className="flex-1">
        <Text numberOfLines={1} className="text-[15px] font-bold tracking-tight text-slate-900">
          {getWalletTransactionTitle(row)}
        </Text>
        <Text className="mt-0.5 text-[11px] font-medium text-slate-400">{dateTimeOf(row.createdAt)}</Text>
        <Text numberOfLines={1} className="mt-1 text-[11px] font-medium text-slate-400">
          Balance: <Text className="font-bold">{isHidden ? "••••••" : vnd(row.balanceAfter)}</Text>
        </Text>
      </View>
      <View className="items-end">
        <Text className="text-[17px] font-bold tracking-tight text-slate-900">{signedVnd(row.amount)}</Text>
        <Text className={`mt-0.5 text-xs font-bold ${state.tone}`}>{state.label}</Text>
        <View className="mt-1 flex-row items-center gap-1.5">
          <View className="h-4 w-4 items-center justify-center rounded-full bg-blue-50">
            <Wallet size={10} color="#84CC16" />
          </View>
          <Text className="text-[11px] font-semibold tracking-tight text-slate-400">
            {row.transactionType.includes("VNPAY") ? "VNPay" : "Store Wallet"}
          </Text>
        </View>
      </View>
    </Pressable>
  );
});

export function LedgerRowShimmer() {
  return (
    <View className="flex-row items-center gap-3 px-1 py-3.5">
      <ShimmerBox className="h-10 w-10 rounded-2xl" />
      <View className="flex-1 gap-2">
        <ShimmerBox className="h-4 w-32 rounded-lg" />
        <ShimmerBox tone="gray100" className="h-3 w-24 rounded-lg" />
        <ShimmerBox tone="gray100" className="h-3 w-20 rounded-lg" />
      </View>
      <View className="items-end gap-2">
        <ShimmerBox className="h-4 w-20 rounded-lg" />
        <ShimmerBox tone="gray100" className="h-3 w-14 rounded-lg" />
        <ShimmerBox tone="gray100" className="h-3 w-16 rounded-lg" />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  icon: { boxShadow: "0 1px 2px rgba(0,0,0,0.05), 0 0 0 4px rgba(248,250,252,0.6)" },
});
