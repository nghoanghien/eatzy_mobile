import React, { forwardRef, memo, useCallback, useEffect, useImperativeHandle, useState } from "react";
import { ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { WalletTransactionResponse } from "@repo/types";
import { Ban, ChevronLeft, MotiView, X, Pressable } from "@repo/ui";
import { OrderDetailShimmer } from "@/components/shimmer";
import {
  AppModal,
  CancellationAlert,
  LogisticsInfo,
  OrderItemsList,
  OrderNotes,
  PaymentSummary,
  PullToRefresh,
  SafetyDisclaimer,
  TransactionInfo,
  transactionDate,
  useItemSheet,
} from "@repo/app-ui";
import { OrderPlaces } from "@/features/orders/components/OrderPlaces";
import { useOrderDetail } from "@/features/orders/hooks/useOrderDetail";

const SLIDE = { type: "timing", duration: 200 } as const;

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
          <TransactionView transaction={transaction} onClose={onClose} onViewOrder={viewOrder} />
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
                <OrderPlaces order={order} onLeave={onClose} />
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

interface TransactionViewProps {
  transaction: WalletTransactionResponse;
  onClose: () => void;
  onViewOrder: (orderId: number) => void;
}

const TransactionView = memo(function TransactionView({ transaction, onClose, onViewOrder }: TransactionViewProps) {
  const insets = useSafeAreaInsets();
  return (
    <>
      <View className="flex-row items-center justify-between p-6 border-b border-gray-100">
        <View>
          <Text className="text-2xl leading-7 font-bold font-anton text-[#1A1A1A] uppercase">Transaction Details</Text>
          <Text className="text-gray-500 text-xs font-semibold mt-1">
            #{transaction.id} • {transactionDate(transaction)}
          </Text>
        </View>
        <CloseButton onPress={onClose} />
      </View>

      <DetailScroll onClose={onClose}>
        <View className="px-4 pt-6" style={{ paddingBottom: 24 + insets.bottom }}>
          <TransactionInfo transaction={transaction} onViewOrder={onViewOrder} />
        </View>
      </DetailScroll>
    </>
  );
});
