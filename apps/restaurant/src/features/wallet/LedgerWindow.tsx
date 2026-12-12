import React from "react";
import { Text, View } from "react-native";
import { dateTimeOf, vnd, type SheetState } from "@repo/app-ui/kit";
import { getWalletTransactionTitle, type WalletTransactionResponse } from "@repo/types";
import { AlertCircle, Banknote, CheckCircle, Clock, FileText, Wallet } from "@repo/ui";
import type { LedgerEntry } from "@/services/restaurant-api/wallet";
import { DetailsWindow, PlainCard, WindowCard, type Badge } from "@/shared/DetailsWindow";
import { isIncoming, typeOf } from "./ledger";

const BADGES: Record<string, Badge> = {
  SUCCESS: { icon: CheckCircle, label: "Success", tone: "lime" },
  FAILED: { icon: AlertCircle, label: "Failed", tone: "red" },
};
const WAITING: Badge = { icon: Clock, label: "Processing", tone: "orange" };

/** A transaction without an order on a tablet: the window of the web for money that is taken out. */
export function LedgerWindow({ sheet, row }: { sheet: SheetState; row: LedgerEntry }) {
  const isWithdrawal = row.transactionType === "WITHDRAWAL";
  const isIn = isIncoming(row);
  const type = typeOf(row.transactionType);
  const isDone = row.status === "SUCCESS";
  const isFailed = row.status === "FAILED";
  const time = dateTimeOf(row.transactionDate || row.createdAt);
  return (
    <DetailsWindow
      sheet={sheet}
      title={isWithdrawal ? "Withdrawal details" : "Transaction details"}
      id={`TRX-${row.id}`}
      time={time}
      badge={BADGES[row.status] ?? WAITING}
      width={isWithdrawal ? 560 : 580}
    >
      <PlainCard className="items-center rounded-[32px] p-6">
        <View
          className={`mb-3 h-12 w-12 items-center justify-center rounded-full ${isIn ? "bg-lime-100" : "bg-red-50"}`}
        >
          <Banknote size={24} color={isIn ? "#65A30D" : "#EF4444"} />
        </View>
        <Text className="text-sm font-bold uppercase tracking-widest text-gray-400">Total {type} amount</Text>
        <Text className="mt-1 font-anton text-4xl leading-[52px] text-gray-900">
          {isIn ? "+" : "-"}
          {vnd(Math.abs(row.amount))}
        </Text>
      </PlainCard>

      <WindowCard icon={Wallet} title="Wallet">
        <View className="flex-row items-center gap-4 p-6">
          <View className="h-12 w-12 items-center justify-center rounded-xl border border-gray-100 bg-lime-50">
            <Wallet size={20} color="#4D7C0F" />
          </View>
          <View className="flex-1">
            <View className="mb-1 flex-row items-center justify-between gap-3">
              <Text className="text-lg font-bold leading-[24px] text-gray-900">Eatzy Wallet</Text>
              <View className="rounded border border-lime-200 bg-lime-100 px-2 py-0.5">
                <Text className="text-xs font-bold uppercase text-lime-700">{type}</Text>
              </View>
            </View>
            {row.description ? (
              <Text className="mb-0.5 text-sm font-medium text-gray-500">
                {getWalletTransactionTitle(row as WalletTransactionResponse)}
              </Text>
            ) : null}
            <Text className="text-sm font-bold text-gray-900">Balance after: {vnd(row.balanceAfter)}</Text>
          </View>
        </View>
      </WindowCard>

      <WindowCard icon={FileText} title="Transaction Timeline">
        <View className="p-6">
          <Step
            tone="lime"
            name={isWithdrawal ? "Request initiated" : "Created"}
            text={isWithdrawal ? "Withdrawal request created" : `${type} started`}
            time={time}
          />
          <Step
            tone={isDone ? "lime" : "gray"}
            name="Processing"
            text={isWithdrawal ? "Bank processing" : "Checked by Eatzy"}
          />
          <Step
            isLast
            tone={isDone ? "lime" : isFailed ? "red" : "gray"}
            name={isDone ? "Completed" : isFailed ? "Failed" : "Pending"}
            text={isDone ? "Funds transferred" : isFailed ? "Transaction failed" : "Waiting for the result"}
          />
        </View>
      </WindowCard>

      <View className="flex-row gap-3 rounded-[20px] border border-gray-100 bg-gray-50 p-4">
        <AlertCircle size={20} color="#9CA3AF" />
        <Text className="flex-1 text-xs leading-[19px] text-gray-500">
          {isWithdrawal
            ? "Bank transfers may take up to 24 hours to appear in your account, depending on banking hours and holidays. "
            : ""}
          If you have any issues, please contact support with transaction ID{" "}
          <Text className="font-bold">TRX-{row.id}</Text>.
        </Text>
      </View>
    </DetailsWindow>
  );
}

const STEPS = {
  lime: { dot: "bg-lime-500", text: "text-lime-600" },
  red: { dot: "bg-red-500", text: "text-red-600" },
  gray: { dot: "bg-gray-300", text: "text-gray-400" },
} as const;

interface StepProps {
  tone: keyof typeof STEPS;
  name: string;
  text: string;
  time?: string;
  isLast?: boolean;
}

const Step = ({ tone, name, text, time, isLast }: StepProps) => (
  <View className="flex-row gap-4">
    <View className="w-3.5 items-center">
      <View className={`h-3.5 w-3.5 rounded-full ${STEPS[tone].dot}`} />
      {/* Dashes instead of a border: Android draws a dashed one on a single side as a plain line */}
      {isLast ? null : (
        <View className="my-1 flex-1 overflow-hidden">
          {Array.from({ length: 16 }, (_, i) => (
            <View key={i} className="mb-1 h-1.5 w-0.5 bg-gray-200" />
          ))}
        </View>
      )}
    </View>
    <View className={`flex-1 ${isLast ? "" : "pb-8"}`}>
      <Text className={`mb-0.5 text-xs font-bold uppercase leading-[15px] ${STEPS[tone].text}`}>{name}</Text>
      <Text className="text-sm font-bold text-gray-900">{text}</Text>
      {time ? <Text className="mt-0.5 text-xs text-gray-400">{time}</Text> : null}
    </View>
  </View>
);
