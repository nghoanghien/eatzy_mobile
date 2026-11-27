import React, { memo } from "react";
import { Text, View } from "react-native";
import {
  WalletTransactionStatus,
  getWalletTransactionTitle,
  isWalletCreditType,
  type WalletTransactionResponse,
} from "@repo/types";
import { formatVnd } from "@repo/lib";
import { AlertCircle, ArrowRight, CheckCircle2, Clock, Pressable } from "@repo/ui";

const CARD_SHADOW = { boxShadow: "0 1px 2px rgba(0,0,0,0.05)" } as const;

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" });
const formatTime = (iso: string) => new Date(iso).toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" });

const timeOf = (tx: WalletTransactionResponse) => tx.transactionDate || tx.createdAt;
export const transactionDate = (tx: WalletTransactionResponse) => formatDate(timeOf(tx));

interface TransactionInfoProps {
  transaction: WalletTransactionResponse;
  /** Instead of the type as the backend writes it. */
  typeName?: string;
  /** More lines among the details. */
  extra?: { label: string; value: string }[];
  onViewOrder: (orderId: number) => void;
}

/** What there is to say about a wallet transaction, for inside a sheet. */
export const TransactionInfo = memo(function TransactionInfo({
  transaction: tx,
  typeName = tx.transactionType,
  extra = [],
  onViewOrder,
}: TransactionInfoProps) {
  const date = timeOf(tx);
  const orderId = tx.order?.id;
  const credit = isWalletCreditType(tx.transactionType);
  const isSuccess = tx.status === WalletTransactionStatus.SUCCESS;
  const isFailed = tx.status === WalletTransactionStatus.FAILED;
  const StatusIcon = isSuccess ? CheckCircle2 : isFailed ? AlertCircle : Clock;
  const statusColor = isSuccess ? "#16A34A" : isFailed ? "#DC2626" : "#EA580C";
  const note = isSuccess
    ? " The transaction has been successfully completed."
    : isFailed
      ? ""
      : " This transaction is currently being processed by the system.";

  return (
    <View className="gap-6">
      <View className="flex-row items-center bg-gray-50 p-4 rounded-3xl">
        <Stat label="Time" value={formatTime(date)} />
        <View className="w-px self-stretch bg-gray-200" />
        <Stat label="Date" value={formatDate(date)} />
        <View className="w-px self-stretch bg-gray-200" />
        <Stat label="Type" value={typeName} isSmall />
      </View>

      <View className="bg-white rounded-[32px] p-5 border-2 border-gray-200 items-center" style={CARD_SHADOW}>
        <Text
          className={`mt-2 text-4xl leading-[44px] font-bold font-anton ${credit ? "text-primary" : "text-[#1A1A1A]"}`}
        >
          {credit ? "+" : "-"}
          {formatVnd(Math.abs(tx.amount))}
        </Text>
        <View className="mt-4 mb-2 flex-row items-center gap-2 px-3 py-1 rounded-full bg-gray-100 border border-gray-200">
          <StatusIcon size={14} color={statusColor} />
          <Text className="text-xs font-bold text-gray-600 uppercase">
            {isSuccess ? "Completed" : isFailed ? "Failed" : "Pending"}
          </Text>
        </View>
      </View>

      {orderId ? (
        <Pressable
          onPress={() => onViewOrder(orderId)}
          className="bg-[#1A1A1A] p-5 rounded-[28px] flex-row items-center justify-between active:scale-[0.98]"
          style={{ boxShadow: "0 20px 25px -5px rgba(0,0,0,0.1)" }}
        >
          <View className="flex-row items-center gap-4">
            <View className="w-12 h-12 bg-white/10 rounded-2xl items-center justify-center">
              <CheckCircle2 size={24} color="#78C841" />
            </View>
            <View>
              <Text className="text-[10px] font-bold text-white/40 uppercase tracking-[2px] mb-0.5">Linked Order</Text>
              <Text className="text-base font-anton text-white uppercase tracking-tight">View Order Details</Text>
            </View>
          </View>
          <View className="w-10 h-10 rounded-full bg-white/10 items-center justify-center">
            <ArrowRight size={20} color="#fff" />
          </View>
        </Pressable>
      ) : null}

      <InfoCard title="Details">
        <View className="gap-1">
          {orderId ? <Row label="Order ID" value={`#${orderId}`} /> : null}
          <Row label="Type" value={typeName} />
          <Row label="Amount" value={formatVnd(Math.abs(tx.amount))} />
          <Row label="Balance After" value={formatVnd(tx.balanceAfter)} />
          {extra.map((row) => (
            <Row key={row.label} {...row} />
          ))}
        </View>
      </InfoCard>

      <InfoCard title="Description">
        <Text className="text-sm pl-2 font-medium text-gray-600 leading-[23px]">
          {tx.description ? `${getWalletTransactionTitle(tx)}.` : ""}
          {note}
        </Text>
      </InfoCard>

      <Text className="text-center text-xs text-gray-400 pb-2">
        Transaction ID: <Text className="text-gray-600">#{tx.id}</Text>
      </Text>
    </View>
  );
});

function Stat({ label, value, isSmall }: { label: string; value: string; isSmall?: boolean }) {
  return (
    <View className="flex-1 items-center px-2 min-w-0">
      <Text className="text-[10px] text-gray-400 font-bold uppercase tracking-wider mb-1">{label}</Text>
      <Text
        numberOfLines={1}
        className={`font-bold text-[#1A1A1A] font-anton ${isSmall ? "text-[11px] leading-6 uppercase" : "text-base"}`}
      >
        {value}
      </Text>
    </View>
  );
}

function InfoCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View className="bg-white rounded-[32px] p-5 border-2 border-gray-200" style={CARD_SHADOW}>
      <Text className="text-lg leading-6 font-bold font-anton text-[#1A1A1A] mb-3 uppercase">{title}</Text>
      {children}
    </View>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View className="flex-row justify-between items-center p-1">
      <Text className="text-sm font-bold text-gray-500">{label}</Text>
      <Text className="text-sm font-bold text-[#1A1A1A] text-right">{value}</Text>
    </View>
  );
}
