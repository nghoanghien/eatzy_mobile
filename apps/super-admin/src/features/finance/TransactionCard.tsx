import React from "react";
import { StyleSheet, Text, View } from "react-native";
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
      className="rounded-[28px] bg-white p-4 active:scale-[0.98]"
      style={styles.card}
    >
      <View className="flex-row items-center gap-3">
        <View className={`h-12 w-12 items-center justify-center rounded-2xl ${isIn ? "bg-lime-100" : "bg-gray-100"}`}>
          <Icon size={20} color={isIn ? "#4D7C0F" : "#4B5563"} strokeWidth={2.5} />
        </View>
        <View className="flex-1">
          <Text numberOfLines={1} className="text-[15px] font-bold text-[#1A1A1A]">
            {typeOf(row.transactionType)}
          </Text>
          <Text numberOfLines={1} className="mt-0.5 text-xs font-medium text-gray-500">
            {ownerOf(row)}
          </Text>
        </View>
        <View className="items-end">
          <Text className={`text-base font-bold ${isIn ? "text-lime-700" : "text-[#1A1A1A]"}`}>
            {signedVnd(signedAmountOf(row))}
          </Text>
          <Text className="mt-0.5 text-[11px] font-bold" style={{ color: TONES[status.tone].front }}>
            {status.label}
          </Text>
        </View>
      </View>
      {row.description ? (
        <Text numberOfLines={1} className="mt-3 text-[13px] font-medium text-gray-500">
          {row.description}
        </Text>
      ) : null}
      <View className="mt-3 flex-row justify-between border-t border-gray-100 pt-3">
        <Text className="text-[11px] font-semibold text-gray-400">
          {referenceOf(row.id)} · {dateTimeOf(row.createdAt)}
        </Text>
        <Text className="text-[11px] font-semibold text-gray-400">Số dư {vnd(row.balanceAfter)}</Text>
      </View>
    </Pressable>
  );
});

const styles = StyleSheet.create({ card: { boxShadow: "0 1px 3px rgba(0,0,0,0.04)" } });
