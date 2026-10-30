import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { formatVnd } from "@repo/lib";
import {
  WalletDisplayStatus,
  WalletTransactionType,
  isWalletCreditType,
  isWalletDebitType,
  isWalletEarningType,
  type DriverWalletTransaction,
} from "@repo/types";
import {
  ArrowDownLeft,
  ArrowUpRight,
  Bike,
  DollarSign,
  RefreshCw,
  haptic,
} from "@repo/ui";

function TransactionIcon({ type }: { type: WalletTransactionType | string }) {
  if (isWalletEarningType(type)) {
    return <Bike size={20} color="#78C841" />;
  }
  if (isWalletDebitType(type)) {
    return <ArrowUpRight size={20} color="#EF4444" />;
  }
  if (type === WalletTransactionType.REFUND) {
    return <RefreshCw size={20} color="#3B82F6" />;
  }
  if (isWalletCreditType(type)) {
    return <ArrowDownLeft size={20} color="#22C55E" />;
  }
  return <DollarSign size={20} color="#6B7280" />;
}

function getIconBgClass(type: WalletTransactionType | string): string {
  if (isWalletEarningType(type)) return "bg-primary/10";
  if (isWalletDebitType(type)) return "bg-red-50";
  if (type === WalletTransactionType.REFUND) return "bg-blue-50";
  if (isWalletCreditType(type)) return "bg-green-50";
  return "bg-gray-50";
}

function getStatusClasses(status: WalletDisplayStatus): {
  container: string;
  text: string;
} {
  switch (status) {
    case WalletDisplayStatus.COMPLETED:
      return { container: "bg-green-50", text: "text-green-600" };
    case WalletDisplayStatus.PENDING:
      return { container: "bg-yellow-50", text: "text-yellow-700" };
    case WalletDisplayStatus.FAILED:
      return { container: "bg-red-50", text: "text-red-600" };
    default:
      return { container: "bg-gray-50", text: "text-gray-600" };
  }
}

interface TransactionCardProps {
  transaction: DriverWalletTransaction;
  onPress?: () => void;
}

export default function TransactionCard({
  transaction,
  onPress,
}: TransactionCardProps) {
  const isPositive = isWalletCreditType(transaction.type);
  const date = new Date(transaction.timestamp);
  const formattedDate = date.toLocaleDateString("vi-VN");
  const formattedTime = date.toLocaleTimeString("vi-VN", {
    hour: "2-digit",
    minute: "2-digit",
  });
  const statusStyles = getStatusClasses(transaction.status);

  const handlePress = () => {
    haptic.selection();
    onPress?.();
  };

  return (
    <Pressable
      onPress={handlePress}
      style={styles.cardShadow}
      className="bg-white px-4 py-5 rounded-3xl flex-row items-center justify-between border border-gray-100 active:scale-[0.98]"
    >
      <View className="flex-row items-center gap-3 flex-1 pr-3">
        <View
          className={`w-10 h-10 shrink-0 rounded-full items-center justify-center ${getIconBgClass(
            transaction.type
          )}`}
        >
          <TransactionIcon type={transaction.type} />
        </View>
        <View className="flex-1 min-w-0">
          <Text
            numberOfLines={1}
            className="text-sm font-bold text-[#1A1A1A]"
          >
            {transaction.description}
          </Text>
          <Text className="text-xs text-gray-400 font-medium mt-0.5">
            {formattedDate} • {formattedTime}
          </Text>
        </View>
      </View>

      <View className="items-end shrink-0">
        <Text
          className={`font-bold font-anton text-base ${
            isPositive ? "text-primary" : "text-[#1A1A1A]"
          }`}
        >
          {isPositive ? "+" : "-"}
          {formatVnd(Math.abs(transaction.amount))}
        </Text>
        {transaction.status !== WalletDisplayStatus.COMPLETED && (
          <View
            className={`px-1.5 py-0.5 rounded mt-0.5 ${statusStyles.container}`}
          >
            <Text
              className={`text-[10px] font-bold uppercase tracking-wide ${statusStyles.text}`}
            >
              {transaction.status}
            </Text>
          </View>
        )}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  cardShadow: {
    boxShadow: "0 2px 10px rgba(0, 0, 0, 0.03)",
  },
});
