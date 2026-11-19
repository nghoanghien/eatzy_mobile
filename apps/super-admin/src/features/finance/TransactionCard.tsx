import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { ShimmerBox } from "@repo/app-ui";
import type { WalletTransactionResponse } from "@repo/types";
import { ArrowDownLeft, ArrowUpRight, Pressable } from "@repo/ui";
import { TONES } from "@/components/Pill";
import { dateTimeOf, referenceOf, signedVnd, vnd } from "@/shared/format";
import { transactionStatus } from "@/shared/labels";
import { isIncoming, ownerOf, signedAmountOf, typeOf } from "./transaction";

interface TransactionCardProps {
  row: WalletTransactionResponse;
  onPress: (row: WalletTransactionResponse) => void;
}

/** One line of the ledger, in the look of the wallet of the store app. */
export const TransactionCard = React.memo(function TransactionCard({ row, onPress }: TransactionCardProps) {
  const isIn = isIncoming(row);
  const Icon = isIn ? ArrowDownLeft : ArrowUpRight;
  const status = transactionStatus(row.status);
  return (
    <Pressable
      onPress={() => onPress(row)}
      accessibilityRole="button"
      accessibilityLabel={`${referenceOf(row.id)}, ${typeOf(row.transactionType)}`}
      className="flex-row items-center gap-3 px-1 py-4 active:scale-[0.98]"
    >
      <View
        className="h-11 w-11 items-center justify-center rounded-2xl border border-slate-100 bg-white"
        style={styles.icon}
      >
        <Icon size={20} color={isIn ? "#65A30D" : "#374151"} strokeWidth={2.4} />
      </View>
      <View className="flex-1 gap-0.5">
        <Text numberOfLines={1} className="text-[15px] font-bold tracking-tight text-[#1A1A1A]">
          {typeOf(row.transactionType)}
        </Text>
        <Text numberOfLines={1} className="text-xs font-medium text-gray-400">
          {dateTimeOf(row.createdAt)}
        </Text>
        <Text numberOfLines={1} className="text-[11px] font-medium text-gray-400">
          Số dư: {vnd(row.balanceAfter)}
        </Text>
      </View>
      <View className="max-w-[45%] items-end gap-0.5">
        <Text className={`text-base font-bold tracking-tight ${isIn ? "text-lime-600" : "text-[#1A1A1A]"}`}>
          {signedVnd(signedAmountOf(row))}
        </Text>
        <Text className="text-xs font-bold" style={{ color: TONES[status.tone].dot }}>
          {status.label}
        </Text>
        <Text numberOfLines={1} className="text-[11px] font-medium text-gray-400">
          {ownerOf(row)}
        </Text>
      </View>
    </Pressable>
  );
});

/** The shape of the line above, while it is loading. */
export function TransactionShimmer() {
  return (
    <View className="flex-row items-center gap-3 px-1 py-4">
      <ShimmerBox className="h-11 w-11 rounded-2xl" />
      <View className="flex-1 gap-2">
        <ShimmerBox className="h-4 w-32 rounded-lg" />
        <ShimmerBox tone="gray100" className="h-3 w-24 rounded-lg" />
        <ShimmerBox tone="gray100" className="h-2.5 w-20 rounded-lg" />
      </View>
      <View className="items-end gap-2">
        <ShimmerBox className="h-4 w-24 rounded-lg" />
        <ShimmerBox tone="gray100" className="h-3 w-16 rounded-lg" />
        <ShimmerBox tone="gray100" className="h-2.5 w-12 rounded-lg" />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({ icon: { boxShadow: "0 1px 3px rgba(0,0,0,0.06)" } });
