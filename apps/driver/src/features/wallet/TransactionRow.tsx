import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { ShimmerBox } from "@repo/app-ui";
import { Pill, dateOf, timeOf, vnd } from "@repo/app-ui/kit";
import { getWalletTransactionTypeLabel, isWalletEarningType, type WalletTransactionResponse } from "@repo/types";
import { ArrowDownLeft, ArrowUpRight, Bike, DollarSign, Pressable, RefreshCw } from "@repo/ui";
import { isIncoming } from "./wallet";

function lookOf(row: WalletTransactionResponse) {
  const type = row.transactionType;
  if (isWalletEarningType(type)) return { icon: Bike, back: "bg-lime-100", ink: "#4D7C0F" };
  if (type === "REFUND") return { icon: RefreshCw, back: "bg-blue-50", ink: "#2563EB" };
  if (!isIncoming(row)) return { icon: ArrowUpRight, back: "bg-red-50", ink: "#EF4444" };
  if (/DEPOSIT|RECEIVED/.test(type)) return { icon: ArrowDownLeft, back: "bg-green-50", ink: "#16A34A" };
  return { icon: DollarSign, back: "bg-gray-100", ink: "#6B7280" };
}

interface TransactionRowProps {
  row: WalletTransactionResponse;
  onPress: (row: WalletTransactionResponse) => void;
}

export const TransactionRow = React.memo(function TransactionRow({ row, onPress }: TransactionRowProps) {
  const { icon: Icon, back, ink } = lookOf(row);
  const isIn = isIncoming(row);
  const at = row.transactionDate || row.createdAt;
  const title = row.description || getWalletTransactionTypeLabel(row.transactionType);
  const amount = `${isIn ? "+" : "-"}${vnd(Math.abs(row.amount))}`;
  return (
    <Pressable
      onPress={() => onPress(row)}
      accessibilityRole="button"
      accessibilityLabel={`${title}, ${amount}`}
      className="flex-row items-center gap-3 rounded-3xl border border-gray-100 bg-white p-4 active:scale-[0.98]"
      style={styles.row}
    >
      <View className={`h-10 w-10 items-center justify-center rounded-full ${back}`}>
        <Icon size={20} color={ink} strokeWidth={2.3} />
      </View>
      <View className="flex-1">
        <Text numberOfLines={1} className="text-[15px] font-bold tracking-tight text-[#1A1A1A]">
          {title}
        </Text>
        <Text className="mt-0.5 text-[11px] font-medium text-gray-400">
          {dateOf(at)} • {timeOf(at)}
        </Text>
      </View>
      <View className="items-end gap-1">
        <Text className={`text-base font-bold tracking-tight ${isIn ? "text-primary" : "text-[#1A1A1A]"}`}>
          {amount}
        </Text>
        {row.status === "SUCCESS" ? null : (
          <Pill
            label={row.status === "FAILED" ? "Failed" : "Processing"}
            tone={row.status === "FAILED" ? "red" : "amber"}
          />
        )}
      </View>
    </Pressable>
  );
});

export function TransactionRowShimmer() {
  return (
    <View className="flex-row items-center gap-3 rounded-3xl border border-gray-100 bg-white p-4">
      <ShimmerBox className="h-10 w-10 rounded-full" />
      <View className="flex-1 gap-2">
        <ShimmerBox className="h-4 w-36 rounded-lg" />
        <ShimmerBox tone="gray100" className="h-3 w-24 rounded-lg" />
      </View>
      <ShimmerBox className="h-4 w-20 rounded-lg" />
    </View>
  );
}

const styles = StyleSheet.create({ row: { boxShadow: "0 2px 10px rgba(0,0,0,0.03)" } });
