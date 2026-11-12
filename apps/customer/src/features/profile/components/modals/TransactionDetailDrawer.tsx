import React, { forwardRef, memo, useCallback, useEffect, useImperativeHandle, useState } from "react";
import { ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { WalletTransactionStatus, type WalletTransactionResponse } from "@repo/types";
import { formatVnd } from "@repo/lib";
import { AlertCircle, ArrowRight, Ban, CheckCircle2, ChevronLeft, Clock, MotiView, X, Pressable } from "@repo/ui";
import { OrderDetailShimmer } from "@/components/shimmer";
import { PullToRefresh } from "@/components/ui/PullToRefresh";
import { AppModal } from "@/components/ui/AppModal";
import { useItemSheet } from "@/hooks/useItemSheet";
import {
  CancellationAlert,
  DriverCard,
  LogisticsInfo,
  MobileCarousel,
  OrderItemsList,
  OrderNotes,
  PaymentSummary,
  RestaurantCard,
  SafetyDisclaimer,
} from "@/features/orders/components/order-detail";
import { useOrderDetail } from "@/features/orders/hooks/useOrderDetail";
import { isCredit } from "../transactions";

const CARD_SHADOW = { boxShadow: "0 1px 2px rgba(0,0,0,0.05)" } as const;
const SLIDE = { type: "timing", duration: 200 } as const;

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" });
const formatTime = (iso: string) => new Date(iso).toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" });

export interface TransactionDetailHandle {
  open: (transaction: WalletTransactionResponse) => void;
}

interface TransactionDetailDrawerProps {
  /** Any transaction of the list: the sheet is built with it before one is tapped. */
  first?: WalletTransactionResponse;
}

/**
 * A wallet transaction, with its order one step further inside the same sheet. Keeps to itself whether it is open: the
 * list behind it must not render for that.
 */
function TransactionDetailDrawer({ first }: TransactionDetailDrawerProps, ref: React.Ref<TransactionDetailHandle>) {
  const sheet = useItemSheet(first, 1200);
  const { item: transaction, session, open, close: onClose } = sheet;
  useImperativeHandle(ref, () => ({ open }), [open]);
  const [view, setView] = useState<"info" | "order">("info");
  const { order, isLoading, fetchOrder, clearOrder } = useOrderDetail();

  useEffect(() => {
    setView("info");
    clearOrder();
  }, [session, clearOrder]);

  const viewOrder = useCallback(
    (id: number) => {
      setView("order");
      void fetchOrder(id);
    },
    [fetchOrder],
  );

  if (!transaction) return null;

  // The system back button leaves the order first
  const handleRequestClose = () => (view === "order" ? setView("info") : onClose());

  return (
    <AppModal
      visible={sheet.isOpen}
      name={sheet.name}
      backdropName={sheet.backdropName}
      keepMounted={sheet.isPrepared}
      onClose={onClose}
      onRequestClose={handleRequestClose}
      height="92%"
      className="bg-white"
    >
      {view === "info" ? (
        <MotiView
          key="info"
          from={{ opacity: 0, translateX: -20 }}
          animate={{ opacity: 1, translateX: 0 }}
          transition={SLIDE}
          className="flex-1"
        >
          <TransactionInfo transaction={transaction} onClose={onClose} onViewOrder={viewOrder} />
        </MotiView>
      ) : (
        <MotiView
          key="order"
          from={{ opacity: 0, translateX: 20 }}
          animate={{ opacity: 1, translateX: 0 }}
          transition={SLIDE}
          className="flex-1"
        >
          <View className="flex-row items-center justify-between p-6 border-b border-gray-100">
            <Pressable
              onPress={() => setView("info")}
              className="flex-row items-center gap-1.5 p-2 pr-4 bg-gray-100 rounded-full active:scale-95"
            >
              <ChevronLeft size={20} color="#374151" />
              <Text className="text-sm font-bold font-anton text-gray-700 uppercase">Back</Text>
            </Pressable>
            <View className="items-center">
              <Text className="text-xl leading-6 font-bold font-anton text-[#1A1A1A] uppercase">Order Content</Text>
              <Text className="text-[10px] font-bold text-gray-400 uppercase tracking-[2px] mt-1.5">
                #ID:{order?.id ?? "..."}
              </Text>
            </View>
            <CloseButton onPress={onClose} />
          </View>

          <DetailScroll onClose={onClose}>
            {isLoading ? (
              <View className="p-3 bg-[#F8F9FA]">
                <OrderDetailShimmer />
              </View>
            ) : order ? (
              <View className="gap-3 p-3 bg-[#F8F9FA]">
                {order.orderStatus === "CANCELLED" && <CancellationAlert reason={order.cancellationReason} />}
                <MobileCarousel>
                  <RestaurantCard restaurant={order.restaurant} onLeave={onClose} />
                  <DriverCard driver={order.driver} />
                </MobileCarousel>
                <OrderItemsList order={order} />
                <LogisticsInfo order={order} />
                <PaymentSummary order={order} />
                <View className="gap-6 mb-10">
                  {order.specialInstructions ? <OrderNotes notes={order.specialInstructions} /> : null}
                  <SafetyDisclaimer />
                </View>
              </View>
            ) : (
              <View className="items-center justify-center p-20">
                <View className="opacity-20 mb-4">
                  <Ban size={48} color="#9CA3AF" />
                </View>
                <Text className="text-base font-bold uppercase tracking-widest text-gray-400">Order not found</Text>
              </View>
            )}
          </DetailScroll>
        </MotiView>
      )}
    </AppModal>
  );
}

export default memo(forwardRef(TransactionDetailDrawer));

function CloseButton({ onPress }: { onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityLabel="Close"
      className="w-9 h-9 bg-gray-100 rounded-full items-center justify-center active:scale-95"
    >
      <X size={20} color="#374151" />
    </Pressable>
  );
}

/** Pulling the content down closes the sheet, as on the web. */
function DetailScroll({ onClose, children }: { onClose: () => void; children: React.ReactNode }) {
  return (
    <ScrollView
      className="flex-1"
      showsVerticalScrollIndicator={false}
      refreshControl={
        <PullToRefresh
          onRefresh={onClose}
          pullText="Pull to close"
          releaseText="Release to close"
          refreshingText="Closing..."
          inSheet
        />
      }
    >
      {children}
    </ScrollView>
  );
}

interface TransactionInfoProps {
  transaction: WalletTransactionResponse;
  onClose: () => void;
  onViewOrder: (orderId: number) => void;
}

const TransactionInfo = memo(function TransactionInfo({ transaction: tx, onClose, onViewOrder }: TransactionInfoProps) {
  const insets = useSafeAreaInsets();
  const date = tx.transactionDate || tx.createdAt;
  const orderId = tx.order?.id;
  const credit = isCredit(tx.transactionType);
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
    <>
      <View className="flex-row items-center justify-between p-6 border-b border-gray-100">
        <View>
          <Text className="text-2xl leading-7 font-bold font-anton text-[#1A1A1A] uppercase">Transaction Details</Text>
          <Text className="text-gray-500 text-xs font-semibold mt-1">
            #{tx.id} • {formatDate(date)}
          </Text>
        </View>
        <CloseButton onPress={onClose} />
      </View>

      <DetailScroll onClose={onClose}>
        <View className="px-4 pt-6 gap-6" style={{ paddingBottom: 24 + insets.bottom }}>
          <View className="flex-row items-center bg-gray-50 p-4 rounded-3xl">
            <Stat label="Time" value={formatTime(date)} />
            <View className="w-px self-stretch bg-gray-200" />
            <Stat label="Date" value={formatDate(date)} />
            <View className="w-px self-stretch bg-gray-200" />
            <Stat label="Type" value={tx.transactionType} isSmall />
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
                  <Text className="text-[10px] font-bold text-white/40 uppercase tracking-[2px] mb-0.5">
                    Linked Order
                  </Text>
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
              <Row label="Type" value={tx.transactionType} />
              <Row label="Amount" value={formatVnd(Math.abs(tx.amount))} />
              <Row label="Balance After" value={formatVnd(tx.balanceAfter)} />
            </View>
          </InfoCard>

          <InfoCard title="Description">
            <Text className="text-sm pl-2 font-medium text-gray-600 leading-[23px]">
              {tx.description}.{note}
            </Text>
          </InfoCard>

          <Text className="text-center text-xs text-gray-400 pb-2">
            Transaction ID: <Text className="text-gray-600">#{tx.id}</Text>
          </Text>
        </View>
      </DetailScroll>
    </>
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
