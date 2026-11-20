import React from "react";
import { Pressable, Text, View } from "react-native";
import { WalletTransactionStatus, type WalletTransactionResponse } from "@repo/types";
import { formatVnd } from "@repo/lib";
import { X } from "@repo/ui";
import { AppModal } from "@/components/ui/AppModal";
import { formatTxDate, getTransactionIcon, isCredit } from "../sections/PaymentMethodsSection";

interface TransactionDetailDrawerProps {
  transaction: WalletTransactionResponse | null;
  isOpen: boolean;
  onClose: () => void;
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View className="flex-row items-center justify-between py-3 border-b border-gray-50">
      <Text className="text-gray-400 font-medium text-sm">{label}</Text>
      <Text className="font-bold text-[#1A1A1A] text-sm max-w-[60%] text-right">{value}</Text>
    </View>
  );
}

/** Bottom sheet with every field of a wallet transaction. */
export default function TransactionDetailDrawer({ transaction, isOpen, onClose }: TransactionDetailDrawerProps) {
  if (!transaction) return null;
  const credit = isCredit(transaction.transactionType);
  const failed = transaction.status === WalletTransactionStatus.FAILED;
  const pending = transaction.status === WalletTransactionStatus.PENDING;
  const Icon = getTransactionIcon(transaction.transactionType, transaction.status);
  const statusText = failed ? "Failed" : pending ? "Processing" : "Success";

  return (
    <AppModal visible={isOpen} onClose={onClose} height="auto" className="bg-white">
      <View className="flex-row items-center justify-between p-6 pb-2">
        <Text className="text-2xl font-anton font-bold uppercase text-[#1A1A1A]">Transaction</Text>
        <Pressable onPress={onClose} className="w-10 h-10 rounded-full bg-gray-100 items-center justify-center">
          <X size={20} color="#4B5563" />
        </Pressable>
      </View>

      <View className="items-center py-6 gap-3">
        <View className={`w-16 h-16 rounded-3xl items-center justify-center ${failed ? "bg-red-50" : pending ? "bg-amber-50" : credit ? "bg-lime-50" : "bg-gray-50"}`}>
          <Icon size={30} color={failed ? "#EF4444" : pending ? "#D97706" : credit ? "#65A30D" : "#6B7280"} />
        </View>
        <Text className={`font-anton text-4xl ${failed ? "text-gray-300" : credit ? "text-lime-600" : "text-[#1A1A1A]"}`}>
          {credit ? "+" : "-"}
          {formatVnd(transaction.amount)}
        </Text>
        <Text className="text-xs font-bold uppercase tracking-widest text-gray-400">{statusText}</Text>
      </View>

      <View className="px-6 pb-8">
        <Row label="Description" value={transaction.description} />
        <Row label="Type" value={String(transaction.transactionType).replace(/_/g, " ")} />
        <Row label="Date" value={formatTxDate(transaction.transactionDate || transaction.createdAt)} />
        <Row label="Balance after" value={formatVnd(transaction.balanceAfter)} />
        {transaction.order?.id ? <Row label="Order" value={`#${transaction.order.id}`} /> : null}
        <Row label="Transaction ID" value={`#${transaction.id}`} />
      </View>
    </AppModal>
  );
}
