import React, { useMemo } from "react";
import { Pressable, RefreshControl, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { formatVnd } from "@repo/lib";
import {
  WalletDisplayStatus,
  WalletTransactionType,
  getWalletTransactionTypeLabel,
  isWalletCreditType,
  type DriverWalletTransaction,
} from "@repo/types";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Clock,
  X,
  haptic,
  toast,
} from "@repo/ui";

interface TransactionInfoViewProps {
  transaction: DriverWalletTransaction;
  onClose: () => void;
  onViewOrder: (orderId: number) => void;
}

export default function TransactionInfoView({
  transaction,
  onClose,
  onViewOrder,
}: TransactionInfoViewProps) {
  const insets = useSafeAreaInsets();
  const isPositive = useMemo(
    () => isWalletCreditType(transaction.type),
    [transaction.type]
  );

  const handleCopyId = () => {
    haptic.selection();
    toast.success("Copied successfully", {
      description: `Transaction ID #${transaction.id}`,
    });
  };

  const details = useMemo(() => {
    const tx = transaction;
    switch (tx.type) {
      case WalletTransactionType.DELIVERY_EARNING:
        return {
          title: "DELIVERY EARNING",
          items: [
            { label: "Order ID", value: tx.referenceId ? `#${tx.referenceId}` : "N/A" },
            { label: "Type", value: "Delivery Fee" },
            { label: "Amount", value: formatVnd(tx.amount) },
            { label: "Balance After", value: formatVnd(tx.balanceAfter) },
          ],
        };
      case WalletTransactionType.WITHDRAWAL:
        return {
          title: "WITHDRAWAL DETAILS",
          items: [
            { label: "Type", value: "Bank Transfer" },
            { label: "Amount", value: formatVnd(Math.abs(tx.amount)) },
            { label: "Balance After", value: formatVnd(tx.balanceAfter) },
          ],
        };
      case WalletTransactionType.DEPOSIT:
      case WalletTransactionType.DEPOSIT_VNPAY:
        return {
          title: "DEPOSIT DETAILS",
          items: [
            {
              label: "Method",
              value:
                tx.type === WalletTransactionType.DEPOSIT_VNPAY
                  ? "VNPay"
                  : "Bank Transfer",
            },
            { label: "Amount", value: formatVnd(tx.amount) },
            { label: "Balance After", value: formatVnd(tx.balanceAfter) },
          ],
        };
      case WalletTransactionType.PAYMENT:
        return {
          title: "PAYMENT DETAILS",
          items: [
            { label: "Order ID", value: tx.referenceId ? `#${tx.referenceId}` : "N/A" },
            { label: "Type", value: "Order Payment" },
            { label: "Amount", value: formatVnd(Math.abs(tx.amount)) },
            { label: "Balance After", value: formatVnd(tx.balanceAfter) },
          ],
        };
      case WalletTransactionType.REFUND:
        return {
          title: "REFUND DETAILS",
          items: [
            { label: "Order ID", value: tx.referenceId ? `#${tx.referenceId}` : "N/A" },
            { label: "Type", value: "Order Refund" },
            { label: "Amount", value: formatVnd(tx.amount) },
            { label: "Balance After", value: formatVnd(tx.balanceAfter) },
          ],
        };
      case WalletTransactionType.COMMISSION_PAID:
        return {
          title: "COMMISSION DETAILS",
          items: [
            { label: "Order ID", value: tx.referenceId ? `#${tx.referenceId}` : "N/A" },
            { label: "Type", value: "Platform Commission" },
            { label: "Amount", value: formatVnd(Math.abs(tx.amount)) },
            { label: "Balance After", value: formatVnd(tx.balanceAfter) },
          ],
        };
      case WalletTransactionType.COD_RECEIVED:
        return {
          title: "COD RECEIVED",
          items: [
            { label: "Order ID", value: tx.referenceId ? `#${tx.referenceId}` : "N/A" },
            { label: "Type", value: "Cash on Delivery" },
            { label: "Amount", value: formatVnd(tx.amount) },
            { label: "Balance After", value: formatVnd(tx.balanceAfter) },
          ],
        };
      default:
        return {
          title: "TRANSACTION DETAILS",
          items: [
            { label: "Transaction ID", value: `#${tx.id}` },
            { label: "Type", value: getWalletTransactionTypeLabel(tx.type) },
            { label: "Amount", value: formatVnd(Math.abs(tx.amount)) },
            { label: "Balance After", value: formatVnd(tx.balanceAfter) },
          ],
        };
    }
  }, [transaction]);

  const { orderId, hasLinkedOrder } = useMemo(() => {
    const raw = transaction.referenceId?.replace(/^#/, "");
    const id = raw ? parseInt(raw, 10) : null;
    return {
      orderId: id,
      hasLinkedOrder: id !== null && !Number.isNaN(id),
    };
  }, [transaction.referenceId]);

  const dateObj = new Date(transaction.timestamp);
  const shortId = transaction.id.includes("-")
    ? transaction.id.split("-")[1]
    : transaction.id;

  return (
    <View className="flex-1 bg-white">
      {/* Header */}
      <View className="flex-row items-center justify-between px-6 py-5 border-b border-gray-100 bg-white">
        <View className="flex-1 pr-3">
          <Text
            numberOfLines={1}
            className="text-2xl font-bold font-anton text-[#1A1A1A] uppercase"
            style={{ lineHeight: 28 }}
          >
            {details.title}
          </Text>
          <Text className="text-gray-500 text-xs font-semibold mt-1">
            #{shortId} • {dateObj.toLocaleDateString("vi-VN")}
          </Text>
        </View>
        <Pressable
          onPress={onClose}
          accessibilityLabel="Đóng chi tiết giao dịch"
          className="p-2.5 bg-gray-100 rounded-full active:scale-90"
        >
          <X size={20} color="#374151" />
        </Pressable>
      </View>

      {/* Scrollable Body */}
      <ScrollView
        className="flex-1"
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={false}
            onRefresh={onClose}
            tintColor="#78C841"
            colors={["#78C841"]}
          />
        }
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingTop: 20,
          paddingBottom: Math.max(insets.bottom, 16) + 24,
          gap: 20,
        }}
      >
        {/* Stats Row */}
        <View className="flex-row items-center justify-between bg-gray-50 p-4 rounded-3xl">
          <View className="items-center flex-1 border-r border-gray-200 px-2">
            <Text className="text-[10px] text-gray-400 font-bold uppercase tracking-wider mb-1">
              Time
            </Text>
            <Text className="text-base font-bold text-[#1A1A1A] font-anton">
              {dateObj.toLocaleTimeString("vi-VN", {
                hour: "2-digit",
                minute: "2-digit",
              })}
            </Text>
          </View>
          <View className="items-center flex-1 border-r border-gray-200 px-2">
            <Text className="text-[10px] text-gray-400 font-bold uppercase tracking-wider mb-1">
              Date
            </Text>
            <Text className="text-base font-bold text-[#1A1A1A] font-anton">
              {dateObj.toLocaleDateString("vi-VN", {
                day: "2-digit",
                month: "2-digit",
              })}
            </Text>
          </View>
          <View className="items-center flex-1 px-2 min-w-0">
            <Text className="text-[10px] text-gray-400 font-bold uppercase tracking-wider mb-1">
              Type
            </Text>
            <Text
              numberOfLines={1}
              className="text-[11px] font-bold text-[#1A1A1A] font-anton uppercase"
            >
              {getWalletTransactionTypeLabel(transaction.type)}
            </Text>
          </View>
        </View>

        {/* Amount Section */}
        <View className="bg-white rounded-[32px] p-5 border-2 border-gray-200 items-center">
          <View className="py-2 items-center">
            <Text
              className={`text-4xl font-bold font-anton ${
                isPositive ? "text-primary" : "text-[#1A1A1A]"
              }`}
              style={{ lineHeight: 44 }}
            >
              {isPositive ? "+" : "-"}
              {formatVnd(Math.abs(transaction.amount))}
            </Text>

            <View className="mt-4 flex-row items-center gap-2 px-3 py-1 rounded-full bg-gray-100 border border-gray-200">
              {transaction.status === WalletDisplayStatus.COMPLETED && (
                <CheckCircle2 size={14} color="#16A34A" />
              )}
              {transaction.status === WalletDisplayStatus.PENDING && (
                <Clock size={14} color="#EA580C" />
              )}
              {transaction.status === WalletDisplayStatus.FAILED && (
                <AlertCircle size={14} color="#DC2626" />
              )}
              <Text className="text-xs font-bold text-gray-600 uppercase">
                {transaction.status}
              </Text>
            </View>
          </View>
        </View>

        {/* Action Button for Linked Order */}
        {hasLinkedOrder && orderId !== null && (
          <Pressable
            onPress={() => {
              haptic.selection();
              onViewOrder(orderId);
            }}
            className="w-full bg-[#1A1A1A] p-5 rounded-[28px] flex-row items-center justify-between active:scale-[0.98]"
            style={{ boxShadow: "0 10px 24px rgba(0,0,0,0.12)" }}
          >
            <View className="flex-row items-center gap-4 flex-1">
              <View className="w-12 h-12 bg-white/10 rounded-2xl items-center justify-center">
                <CheckCircle2 size={24} color="#78C841" />
              </View>
              <View className="flex-1">
                <Text className="text-[10px] font-bold text-white/40 uppercase tracking-[0.2em] mb-0.5">
                  Linked Order
                </Text>
                <Text className="text-base font-anton uppercase tracking-tight text-white">
                  View Order Details
                </Text>
              </View>
            </View>
            <View className="w-10 h-10 rounded-full bg-white/10 items-center justify-center">
              <ArrowRight size={20} color="#FFFFFF" />
            </View>
          </Pressable>
        )}

        {/* Info Details */}
        {details.items.length > 0 && (
          <View className="bg-white rounded-[32px] p-5 border-2 border-gray-200">
            <Text className="text-lg font-bold font-anton text-[#1A1A1A] mb-4">
              DETAILS
            </Text>
            <View className="gap-2">
              {details.items.map((item, idx) => (
                <View
                  key={idx}
                  className="flex-row justify-between items-center py-1 px-1"
                >
                  <Text className="text-sm font-bold text-gray-500">
                    {item.label}
                  </Text>
                  <Text className="text-sm font-bold text-[#1A1A1A] text-right">
                    {item.value}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Description Box */}
        <View className="bg-white rounded-[32px] p-5 border-2 border-gray-200">
          <Text className="text-lg font-bold font-anton text-[#1A1A1A] mb-3">
            DESCRIPTION
          </Text>
          <Text className="text-sm pl-1 font-medium text-gray-600 leading-relaxed">
            {transaction.description}.
            {transaction.status === WalletDisplayStatus.PENDING
              ? " This transaction is currently being processed by the system."
              : ""}
            {transaction.status === WalletDisplayStatus.COMPLETED
              ? " The transaction has been successfully completed."
              : ""}
          </Text>
        </View>

        {/* Footer Info */}
        <Pressable
          onPress={handleCopyId}
          className="items-center py-2 active:opacity-60"
        >
          <Text className="text-xs text-gray-400">
            Transaction ID:{" "}
            <Text className="text-gray-600 font-semibold">#{transaction.id}</Text>
          </Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}
