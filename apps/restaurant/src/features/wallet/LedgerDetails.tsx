import React, { useEffect, useState } from "react";
import { ScrollView, Text, View } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { AppModal, EmptyState, ShimmerBox, TransactionInfo, useIsTablet } from "@repo/app-ui";
import { Filled, RoundButton, SheetHeader, type SheetState } from "@repo/app-ui/kit";
import type { WalletTransactionResponse } from "@repo/types";
import { Ban, ChevronLeft, MotiView, Pressable, X } from "@repo/ui";
import { useRestaurantSession } from "@/features/auth/hooks/useRestaurantSession";
import { OrderReceipt } from "@/features/orders/components/OrderReceipt";
import { OrderWindow } from "@/features/orders/components/OrderWindow";
import { mapOrderResponseToRestaurantOrder } from "@/features/orders/utils/order.mappers";
import { restaurantApi } from "@/services/restaurant-api";
import type { LedgerEntry } from "@/services/restaurant-api/wallet";
import { LedgerWindow } from "./LedgerWindow";
import { typeOf } from "./ledger";

const SLIDE = { type: "timing", duration: 200 } as const;

interface LedgerDetailsProps {
  sheet: SheetState & { isInUse: boolean; session: number };
  row: LedgerEntry | null;
}

/**
 * The transaction, with its order one step further inside the same sheet. A tablet shows the order at once, as the web
 * does: its table already has what there is to say about the transaction.
 */
export function LedgerDetails({ sheet, row }: LedgerDetailsProps) {
  const { epoch } = useRestaurantSession();
  const [isOrder, setIsOrder] = useState(false);
  const isTablet = useIsTablet();
  useEffect(() => setIsOrder(false), [sheet.session]);

  const orderId = row?.order?.id;
  const order = useQuery({
    queryKey: ["auth-restaurant", epoch, "order", orderId],
    queryFn: async ({ signal }) =>
      mapOrderResponseToRestaurantOrder(await restaurantApi.orders.detail(orderId!, signal)),
    enabled: !!orderId && (isOrder || (isTablet && sheet.isInUse)),
    retry: false,
    meta: { persist: false, skipGlobalError: true },
  });
  if (!row) return null;
  if (isTablet)
    return orderId ? (
      <OrderWindow
        sheet={sheet}
        order={order.data ?? null}
        id={String(orderId)}
        onRetry={order.isError ? () => void order.refetch() : undefined}
      />
    ) : (
      <LedgerWindow sheet={sheet} row={row} />
    );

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
      {isOrder ? (
        <MotiView
          key="order"
          from={{ opacity: 0, translateX: 20 }}
          animate={{ opacity: 1, translateX: 0 }}
          transition={SLIDE}
          className="flex-1"
        >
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
              <OrderReceipt order={order.data} />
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
        </MotiView>
      ) : (
        <MotiView
          key="info"
          from={{ opacity: 0, translateX: -20 }}
          animate={{ opacity: 1, translateX: 0 }}
          transition={SLIDE}
          className="flex-1"
        >
          <SheetHeader title="Transaction details" onClose={sheet.close} />
          <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
            <View className="px-4 pb-8 pt-6">
              {/* The sheet comes at the tap, whichever transaction was in it before */}
              <Filled contentKey={sheet.contentKey}>
                <TransactionInfo
                  transaction={row as WalletTransactionResponse}
                  typeName={typeOf(row.transactionType)}
                  onViewOrder={() => setIsOrder(true)}
                />
              </Filled>
            </View>
          </ScrollView>
        </MotiView>
      )}
    </AppModal>
  );
}
