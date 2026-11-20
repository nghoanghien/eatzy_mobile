import React, { useState } from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import {
  WALLET_CREDIT_TYPES,
  WalletTransactionStatus,
  WalletTransactionType,
  type WalletTransactionResponse,
} from "@repo/types";
import { formatVnd } from "@repo/lib";
import {
  ArrowDownLeft,
  ArrowUpRight,
  Ban,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  HandCoins,
  Plus,
  Receipt,
  RefreshCw,
  TextShimmer,
  type LucideIcon,
} from "@repo/ui";
import { useCustomerWalletTransactions } from "../../hooks/useCustomerWalletTransactions";
import TransactionDetailDrawer from "../modals/TransactionDetailDrawer";

export const formatTxDate = (iso: string) =>
  new Date(iso).toLocaleString("vi-VN", { hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit", year: "numeric" });

export function getTransactionIcon(type: string, status: string): LucideIcon {
  if (status === WalletTransactionStatus.FAILED) return Ban;
  if (status === WalletTransactionStatus.PENDING) return Clock;
  switch (type) {
    case WalletTransactionType.DEPOSIT:
    case WalletTransactionType.DEPOSIT_VNPAY:
      return ArrowDownLeft;
    case WalletTransactionType.WITHDRAWAL:
      return ArrowUpRight;
    case WalletTransactionType.PAYMENT:
      return Receipt;
    case WalletTransactionType.REFUND:
      return HandCoins;
    default:
      return RefreshCw;
  }
}

export const isCredit = (type: string) => (WALLET_CREDIT_TYPES as readonly string[]).includes(type);

interface PaymentMethodsSectionProps {
  onOpenManage?: (type: "TOPUP" | "WITHDRAW") => void;
}

/** Wallet balance card + paginated transaction history. */
export default function PaymentMethodsSection({ onOpenManage }: PaymentMethodsSectionProps) {
  const { wallet, transactions, isLoading, isFetchingTransactions, hasNextPage, fetchMoreTransactions } =
    useCustomerWalletTransactions();
  const [showBalance, setShowBalance] = useState(false);
  const [selected, setSelected] = useState<WalletTransactionResponse | null>(null);

  return (
    <View className="gap-4">
      {/* Wallet summary */}
      <View className="w-full bg-[#1A1A1A] rounded-[32px] p-6 overflow-hidden">
        <View className="absolute top-0 right-0 w-32 h-32 bg-lime-500/10 rounded-full -mr-16 -mt-16" />
        <Pressable
          onPress={() => onOpenManage?.("TOPUP")}
          className="absolute top-0 right-0 px-4 py-2 bg-lime-400 rounded-tr-[32px] rounded-bl-[32px] flex-row items-center gap-1.5 active:scale-90"
        >
          <Plus size={14} color="#000" strokeWidth={3} />
          <Text className="font-bold text-black text-[12px]">Top-up</Text>
        </Pressable>

        <Text className="text-[10px] font-bold text-gray-400 uppercase tracking-[3px] mb-2">Current Balance</Text>
        <View className="flex-row items-center gap-3">
          {isLoading ? (
            <TextShimmer height={40} className="w-[150px]" />
          ) : (
            <View className="flex-row items-baseline gap-2">
              <Text className="text-4xl font-anton text-white">
                {wallet ? (showBalance ? Math.floor(wallet.balance).toLocaleString("vi-VN") : "••••••") : "0"}
              </Text>
              <Text className="text-lg font-anton text-lime-500">VNĐ</Text>
            </View>
          )}
          <Pressable onPress={() => setShowBalance((v) => !v)} className="p-2 rounded-full active:bg-white/10">
            {showBalance ? <EyeOff size={20} color="#9CA3AF" /> : <Eye size={20} color="#9CA3AF" />}
          </Pressable>
        </View>

        <Pressable
          onPress={() => onOpenManage?.("WITHDRAW")}
          className="mt-5 self-start flex-row items-center gap-2 px-4 py-2 rounded-full border border-white/20 active:bg-white/10"
        >
          <ArrowUpRight size={14} color="#fff" />
          <Text className="text-white text-xs font-bold">Withdraw</Text>
        </Pressable>
      </View>

      {/* History */}
      <Text className="text-xl font-bold tracking-tight text-[#1A1A1A]">Transaction History</Text>

      {isLoading ? (
        [0, 1, 2, 3].map((i) => <View key={i} className="h-[76px] rounded-[28px] bg-gray-200/60" />)
      ) : transactions.length === 0 ? (
        <View className="items-center py-14 opacity-60">
          <Receipt size={40} color="#9CA3AF" />
          <Text className="text-sm font-bold uppercase tracking-widest text-gray-500 mt-3">No transactions yet</Text>
          <Text className="text-xs text-gray-400">All spending and top-ups will appear here</Text>
        </View>
      ) : (
        <View className="gap-2">
          {transactions.map((tx) => {
            const Icon = getTransactionIcon(tx.transactionType, tx.status);
            const credit = isCredit(tx.transactionType);
            const failed = tx.status === WalletTransactionStatus.FAILED;
            const pending = tx.status === WalletTransactionStatus.PENDING;
            const statusText = tx.status === WalletTransactionStatus.SUCCESS ? "Success" : failed ? "Failed" : "Processing";
            return (
              <Pressable
                key={tx.id}
                onPress={() => setSelected(tx)}
                className="bg-white rounded-[28px] p-4 flex-row items-center gap-3 border border-gray-100/50 active:scale-[0.98]"
              >
                <View
                  className={`w-11 h-11 rounded-2xl items-center justify-center ${
                    failed ? "bg-red-50" : pending ? "bg-amber-50" : credit ? "bg-lime-50" : "bg-gray-50"
                  }`}
                >
                  <Icon size={20} color={failed ? "#EF4444" : pending ? "#D97706" : credit ? "#65A30D" : "#6B7280"} />
                </View>
                <View className="flex-1 min-w-0">
                  <Text numberOfLines={1} className="text-[15px] font-bold text-slate-900 tracking-tight">{tx.description}</Text>
                  <Text className="text-[11px] text-gray-400 font-medium mt-0.5">
                    {formatTxDate(tx.transactionDate || tx.createdAt)} • {statusText}
                  </Text>
                </View>
                <Text
                  className={`font-anton text-base ${failed ? "text-gray-300 line-through" : credit ? "text-lime-600" : "text-[#1A1A1A]"}`}
                >
                  {credit ? "+" : "-"}
                  {formatVnd(tx.amount)}
                </Text>
              </Pressable>
            );
          })}

          {hasNextPage ? (
            <Pressable onPress={fetchMoreTransactions} className="py-4 items-center">
              {isFetchingTransactions ? <ActivityIndicator color="#78C841" /> : <Text className="text-lime-600 font-bold text-sm">Load more</Text>}
            </Pressable>
          ) : (
            <View className="py-8 flex-row items-center justify-center gap-4 opacity-30">
              <View className="h-px bg-gray-400 w-20" />
              <View className="items-center gap-1.5">
                <CheckCircle2 size={14} color="#9CA3AF" />
                <Text className="text-[14px] font-bold text-gray-400 uppercase font-anton tracking-wider">End of list</Text>
              </View>
              <View className="h-px bg-gray-400 w-20" />
            </View>
          )}
        </View>
      )}

      <TransactionDetailDrawer transaction={selected} isOpen={!!selected} onClose={() => setSelected(null)} />
    </View>
  );
}
