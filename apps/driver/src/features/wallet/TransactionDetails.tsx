import React, { useEffect, useState } from "react";
import { ScrollView, Text, View } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { orderApi } from "@repo/api";
import { AppModal, EmptyState, ShimmerBox, TransactionInfo, webTiming } from "@repo/app-ui";
import { Filled, RoundButton, SheetHeader, type SheetState } from "@repo/app-ui/kit";
import { getWalletTransactionTypeLabel, type WalletTransactionResponse } from "@repo/types";
import { Ban, ChevronLeft, MotiView, Pressable, X } from "@repo/ui";
import { TripReport } from "@/features/history/TripReport";

interface TransactionDetailsProps {
  sheet: SheetState & { session: number };
  row: WalletTransactionResponse | null;
}

/** The transaction, with its order one step further inside the same sheet. */
export function TransactionDetails({ sheet, row }: TransactionDetailsProps) {
  const [isOrder, setIsOrder] = useState(false);
  useEffect(() => setIsOrder(false), [sheet.session]);
  const orderId = row?.order?.id;
  const order = useQuery({
    queryKey: ["order-details", String(orderId)],
    queryFn: async () => (await orderApi.getOrderById(orderId!)).data ?? null,
    enabled: !!orderId && isOrder,
    meta: { skipGlobalError: true },
  });
  if (!row) return null;

  return (
    <AppModal
      visible={sheet.isOpen}
      name={sheet.name}
      backdropName={sheet.backdropName}
      keepMounted={sheet.isPrepared}
      onClose={sheet.close}
      // The system back button leaves the order first
      onRequestClose={() => (isOrder ? setIsOrder(false) : sheet.close())}
      height="92%"
      className="bg-white"
    >
      <MotiView
        key={isOrder ? "order" : "info"}
        from={{ opacity: 0, translateX: isOrder ? 20 : -20 }}
        animate={{ opacity: 1, translateX: 0 }}
        transition={webTiming(200)}
        className="flex-1"
      >
        {isOrder ? (
          <>
            <View className="flex-row items-center justify-between border-b border-gray-100 px-6 py-5">
              <Pressable
                onPress={() => setIsOrder(false)}
                accessibilityRole="button"
                className="flex-row items-center gap-1.5 rounded-full bg-gray-100 p-2 pr-4 active:scale-95"
              >
                <ChevronLeft size={20} color="#374151" />
                <Text className="text-sm font-bold text-gray-700">Back</Text>
              </Pressable>
              <Text className="font-anton text-xl font-bold uppercase leading-[28px] text-[#1A1A1A]">
                Order #{orderId}
              </Text>
              <RoundButton icon={X} label="Close" onPress={sheet.close} />
            </View>
            <ScrollView
              className="flex-1 bg-[#F8F9FA]"
              showsVerticalScrollIndicator={false}
              contentContainerClassName="gap-3 p-3 pb-10"
            >
              {order.data ? (
                <TripReport order={order.data} />
              ) : order.isPending ? (
                [96, 220, 320].map((height) => (
                  <View key={height} style={{ height }}>
                    <ShimmerBox tone="gray100" className="h-full rounded-[32px]" />
                  </View>
                ))
              ) : (
                <EmptyState
                  className="py-16"
                  icon={Ban}
                  title="Order not found"
                  description="It could not be loaded."
                  buttonText="Try again"
                  onButtonPress={() => void order.refetch()}
                />
              )}
            </ScrollView>
          </>
        ) : (
          <>
            <SheetHeader title="Transaction details" onClose={sheet.close} />
            <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
              <View className="px-4 pb-8 pt-6">
                {/* The sheet comes at the tap, whichever transaction was in it before */}
                <Filled contentKey={sheet.contentKey}>
                  <TransactionInfo
                    transaction={row}
                    typeName={getWalletTransactionTypeLabel(row.transactionType)}
                    onViewOrder={() => setIsOrder(true)}
                  />
                </Filled>
              </View>
            </ScrollView>
          </>
        )}
      </MotiView>
    </AppModal>
  );
}
