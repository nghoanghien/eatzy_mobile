import React, { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { WalletTransactionStatus, type WalletTransactionResponse } from "@repo/types";
import { CheckCircle2, Eye, EyeOff, History, MotiView, Plus, Receipt, TextShimmer, Wallet } from "@repo/ui";
import { useCustomerWalletTransactions } from "../../hooks/useCustomerWalletTransactions";
import { ProfileSubPage, type SubPageShell } from "../ProfileSubPage";
import { formatTxDate, getTransactionIcon, isCredit } from "../transactions";
import TransactionDetailDrawer from "../modals/TransactionDetailDrawer";

const STATUS: Record<string, { label: string; color: string }> = {
  [WalletTransactionStatus.SUCCESS]: { label: "Success", color: "text-lime-500" },
  [WalletTransactionStatus.FAILED]: { label: "Failed", color: "text-red-500" },
};
const PENDING = { label: "Processing", color: "text-amber-500" };

const wholeVnd = (amount: number) => `${Math.floor(amount).toLocaleString("vi-VN")}đ`;

interface PaymentMethodsSectionProps {
  shell: SubPageShell;
  onOpenManage: (type: "TOPUP" | "WITHDRAW") => void;
}

/** Wallet balance card + transaction history, loading more while scrolling. */
export default function PaymentMethodsSection({ shell, onOpenManage }: PaymentMethodsSectionProps) {
  const { wallet, transactions, isLoading, isFetchingTransactions, hasNextPage, fetchMoreTransactions } =
    useCustomerWalletTransactions();
  const [showBalance, setShowBalance] = useState(false);
  const [selected, setSelected] = useState<WalletTransactionResponse | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);

  return (
    <ProfileSubPage
      {...shell}
      onEndReached={() => {
        if (hasNextPage && !isFetchingTransactions) void fetchMoreTransactions();
      }}
    >
      <View className="gap-4">
        {/* Balance */}
        <View className="bg-[#1A1A1A] rounded-[32px] p-6 overflow-hidden">
          <LinearGradient
            colors={["rgba(132,204,22,0.12)", "rgba(132,204,22,0)"]}
            start={{ x: 1, y: 0 }}
            end={{ x: 0.35, y: 0.8 }}
            style={styles.glow}
          />
          <Pressable
            onPress={() => onOpenManage("TOPUP")}
            className="absolute top-0 right-0 px-4 py-2 bg-lime-400 rounded-tr-[32px] rounded-bl-[32px] flex-row items-center gap-1.5 active:scale-90"
          >
            <Plus size={14} color="#000" strokeWidth={3} />
            <Text className="font-bold text-black text-[12px]">Top-up</Text>
          </Pressable>

          <Text className="text-[10px] font-bold text-gray-400 uppercase tracking-[2px] mb-2">Current Balance</Text>
          {isLoading ? (
            <TextShimmer height={40} className="w-[150px]" />
          ) : (
            <View className="flex-row items-center gap-3">
              <View className="flex-row items-baseline gap-3">
                <Text className="text-4xl leading-[44px] font-anton text-white">
                  {wallet ? (showBalance ? Math.floor(wallet.balance).toLocaleString("vi-VN") : "••••••") : "0"}
                </Text>
                <Text className="text-lg font-anton text-lime-500">VNĐ</Text>
              </View>
              <Pressable
                onPress={() => setShowBalance((v) => !v)}
                accessibilityLabel={showBalance ? "Hide balance" : "Show balance"}
                hitSlop={6}
                className="ml-2 p-2 bg-white/10 rounded-xl active:scale-90"
              >
                {showBalance ? <EyeOff size={18} color="#fff" /> : <Eye size={18} color="#fff" />}
              </Pressable>
            </View>
          )}
        </View>

        {/* History */}
        <View>
          <View className="flex-row items-center gap-3">
            <View className="w-10 h-10 rounded-2xl bg-slate-50 items-center justify-center">
              <History size={20} color="#1A1A1A" />
            </View>
            <Text className="text-xl font-bold tracking-tight text-[#1A1A1A]">Transaction History</Text>
          </View>

          {isLoading ? (
            [0, 1, 2, 3].map((i) => <RowShimmer key={i} index={i} hasLine={i < 3} />)
          ) : transactions.length === 0 ? (
            <View className="py-20 mt-4 border-2 border-dashed border-gray-100 rounded-[40px] items-center justify-center bg-slate-50/30">
              <View className="opacity-20 mb-4">
                <Receipt size={32} color="#9CA3AF" />
              </View>
              <Text className="text-sm font-bold uppercase tracking-widest text-gray-400">No transactions yet</Text>
              <Text className="text-xs text-gray-400">All spending and top-ups will appear here</Text>
            </View>
          ) : (
            <>
              {transactions.map((tx, i) => (
                <Row
                  key={tx.id}
                  tx={tx}
                  showBalance={showBalance}
                  hasLine={i < transactions.length - 1}
                  onPress={() => {
                    setSelected(tx);
                    setIsDetailOpen(true);
                  }}
                />
              ))}
              {hasNextPage ? (
                [0, 1].map((i) => <RowShimmer key={i} index={i} hasLine={i < 1} />)
              ) : (
                <View className="py-2 mt-4 flex-row items-center justify-center gap-4 opacity-60">
                  <EndLine />
                  <View className="items-center gap-2">
                    <CheckCircle2 size={14} color="#9CA3AF" />
                    <Text className="text-[14px] font-bold text-gray-400 uppercase font-anton tracking-wider">
                      End of list
                    </Text>
                  </View>
                  <EndLine />
                </View>
              )}
            </>
          )}
        </View>
      </View>

      <TransactionDetailDrawer transaction={selected} isOpen={isDetailOpen} onClose={() => setIsDetailOpen(false)} />
    </ProfileSubPage>
  );
}

function EndLine() {
  return (
    <LinearGradient
      colors={["rgba(209,213,219,0)", "#D1D5DB", "rgba(209,213,219,0)"]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 0 }}
      style={{ width: 80, height: 1 }}
    />
  );
}

interface RowProps {
  tx: WalletTransactionResponse;
  showBalance: boolean;
  hasLine: boolean;
  onPress: () => void;
}

function Row({ tx, showBalance, hasLine, onPress }: RowProps) {
  const Icon = getTransactionIcon(tx.transactionType, tx.status);
  const credit = isCredit(tx.transactionType);
  const status = STATUS[tx.status] ?? PENDING;
  return (
    <>
      <Pressable
        onPress={onPress}
        className="flex-row items-center gap-3 py-4 px-1 rounded-[32px] active:scale-[0.98] active:bg-slate-100/70"
      >
        <View
          className="w-10 h-10 rounded-2xl border border-slate-100 items-center justify-center bg-white"
          style={{ boxShadow: "0 0 0 4px rgba(248,250,252,0.3), 0 1px 2px rgba(0,0,0,0.05)" }}
        >
          <Icon size={20} color={credit ? "#78C841" : "#475569"} />
        </View>
        <View className="flex-1 min-w-0">
          <Text numberOfLines={1} className="text-[15px] leading-[22px] font-bold text-slate-900 tracking-tight">
            {tx.description || "Eatzy Transaction"}
          </Text>
          <Text className="text-[11px] leading-4 text-slate-400 font-medium mt-0.5">
            {formatTxDate(tx.transactionDate || tx.createdAt)}
          </Text>
          <Text className="text-[11px] leading-4 text-slate-500 font-medium mt-1 opacity-60">
            Số dư:{" "}
            <Text className="font-bold text-slate-600">{showBalance ? wholeVnd(tx.balanceAfter) : "••••••"}</Text>
          </Text>
        </View>
        <View className="items-end">
          <Text className="text-[17px] leading-[26px] font-bold text-slate-900 tracking-tight">
            {credit ? "+" : ""}
            {wholeVnd(tx.amount)}
          </Text>
          <Text className={`text-[12px] leading-[18px] font-bold mt-0.5 ${status.color}`}>{status.label}</Text>
          <View className="flex-row items-center gap-1.5 mt-1 opacity-60">
            <View className="w-4 h-4 rounded-full bg-blue-50 items-center justify-center">
              <Wallet size={10} color="#84CC16" />
            </View>
            <Text className="text-[11px] leading-4 text-slate-500 font-semibold tracking-tight">
              {tx.transactionType.includes("VNPAY") ? "VNPay" : "Eatzy Wallet"}
            </Text>
          </View>
        </View>
      </Pressable>
      {hasLine && <View className="h-px bg-slate-100 mx-10" />}
    </>
  );
}

function RowShimmer({ index, hasLine }: { index: number; hasLine: boolean }) {
  return (
    <MotiView
      from={{ opacity: 0, translateY: 10 }}
      animate={{ opacity: 1, translateY: 0 }}
      transition={{ type: "timing", duration: 400, delay: index * 50 }}
    >
      <View className="flex-row items-center gap-3 py-4 px-1">
        <View className="w-10 h-10 rounded-2xl bg-gray-200" />
        <View className="flex-1 gap-2">
          <TextShimmer height={18} className="w-40" />
          <TextShimmer height={12} className="w-24" />
        </View>
        <View className="items-end gap-2">
          <TextShimmer height={18} className="w-20" />
          <TextShimmer height={12} className="w-14" />
        </View>
      </View>
      {hasLine && <View className="h-px bg-slate-100 mx-4" />}
    </MotiView>
  );
}

const styles = StyleSheet.create({ glow: { position: "absolute", top: 0, right: 0, width: 180, height: 120 } });
