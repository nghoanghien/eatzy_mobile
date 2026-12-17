import React, { useEffect, useMemo, useState } from "react";
import { ScrollView, Text, View } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { orderApi } from "@repo/api";
import {
  AppModal,
  CancellationAlert,
  DriverCard,
  LogisticsInfo,
  MobileCarousel,
  OrderItemsList,
  OrderNotes,
  PaymentSummary,
  RestaurantCard,
  ShimmerBox,
  TransactionInfo,
} from "@repo/app-ui";
import { formatVnd } from "@repo/lib";
import type { OrderResponse, WalletTransactionResponse } from "@repo/types";
import { Ban, ChevronLeft, MotiView, Phone, Pressable, ShoppingBag, User, Wallet, X } from "@repo/ui";
import { Card, Filled, InfoRow, Pill, RoundButton, SheetHeader, type SheetState } from "@repo/app-ui/kit";
import { orderStatus } from "@/shared/labels";
import { ownerOf, typeOf } from "./transaction";

const SLIDE = { type: "timing", duration: 200 } as const;

interface TransactionDetailsProps {
  sheet: SheetState & { isInUse: boolean; session: number };
  row: WalletTransactionResponse | null;
}

/** The same as in the customer app: the transaction, with its order one step further inside the same sheet. */
export function TransactionDetails({ sheet, row }: TransactionDetailsProps) {
  const [isOrder, setIsOrder] = useState(false);
  useEffect(() => setIsOrder(false), [sheet.session]);

  const orderId = row?.order?.id;
  const order = useQuery({
    queryKey: ["admin-order", orderId],
    queryFn: async () => (await orderApi.getOrderById(orderId!)).data ?? null,
    enabled: !!orderId && sheet.isInUse,
  });
  const extra = useMemo(() => (row ? [{ label: "Wallet Owner", value: ownerOf(row) }] : []), [row]);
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
      isBlurred
    >
      {isOrder ? (
        <MotiView
          key="order"
          from={{ opacity: 0, translateX: 20 }}
          animate={{ opacity: 1, translateX: 0 }}
          transition={SLIDE}
          className="flex-1"
        >
          <View className="flex-row items-center justify-between border-b border-gray-100 p-6">
            <Pressable
              onPress={() => setIsOrder(false)}
              accessibilityRole="button"
              className="flex-row items-center gap-1.5 rounded-full bg-gray-100 p-2 pr-4 active:scale-95"
            >
              <ChevronLeft size={20} color="#374151" />
              <Text className="font-anton text-sm font-bold uppercase text-gray-700">Back</Text>
            </Pressable>
            <View className="items-center">
              <Text className="font-anton text-xl font-bold uppercase leading-[26px] text-[#1A1A1A]">
                Order Content
              </Text>
              <Text className="mt-1 text-[10px] font-bold uppercase tracking-[2px] text-gray-400">#ID:{orderId}</Text>
            </View>
            <RoundButton icon={X} label="Close" onPress={sheet.close} />
          </View>
          <ScrollView className="flex-1 bg-[#F8F9FA]" showsVerticalScrollIndicator={false}>
            {order.data ? <OrderContent order={order.data} /> : order.isPending ? <OrderShimmer /> : <NoOrder />}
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
          <SheetHeader title="Transaction Details" onClose={sheet.close} />
          <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
            <View className="px-4 pb-8 pt-6">
              <Filled contentKey={sheet.contentKey}>
                <TransactionInfo
                  transaction={row}
                  typeName={typeOf(row.transactionType)}
                  extra={extra}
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

function OrderContent({ order }: { order: OrderResponse }) {
  const commission = order.restaurantCommissionAmount ?? 0;
  const net = order.restaurantNetEarning ?? 0;
  const gross = net + commission;
  const { customer, driver, specialInstructions } = order;
  return (
    <View className="gap-3 p-3 pb-10">
      {order.orderStatus === "CANCELLED" ? <CancellationAlert reason={order.cancellationReason} /> : null}
      <MobileCarousel>
        <RestaurantCard restaurant={order.restaurant} />
        <DriverCard driver={driver} />
      </MobileCarousel>
      <OrderItemsList order={order} />
      <LogisticsInfo order={order} />
      <PaymentSummary order={order} />
      <Card title="Contacts" icon={User} aside={<Pill {...orderStatus(order.orderStatus)} />}>
        <InfoRow icon={ShoppingBag} label="Customer" value={customer.name} />
        <InfoRow icon={Phone} label="Customer phone" value={customer.phoneNumber} canCopy />
        {driver ? <InfoRow icon={Phone} label="Driver phone" value={driver.phoneNumber} canCopy /> : null}
      </Card>
      <Card title="Store Earnings" icon={Wallet}>
        <View className="gap-3.5">
          <Line label="Order value" value={formatVnd(gross)} />
          <Line
            label={
              gross > 0 ? `Platform commission (${Math.round((commission / gross) * 100)}%)` : "Platform commission"
            }
            value={`-${formatVnd(commission)}`}
          />
          <View className="h-px bg-gray-200/50" />
          <View className="flex-row items-center justify-between">
            <Text className="text-base font-bold text-[#1A1A1A]">Store Receives</Text>
            <Text className="font-anton text-[22px] leading-8 text-primary">{formatVnd(net)}</Text>
          </View>
        </View>
      </Card>
      {specialInstructions ? <OrderNotes notes={specialInstructions} /> : null}
    </View>
  );
}

const Line = ({ label, value }: { label: string; value: string }) => (
  <View className="flex-row items-center justify-between gap-4">
    <Text className="text-sm font-medium text-gray-500">{label}</Text>
    <Text className="text-sm font-bold text-gray-900">{value}</Text>
  </View>
);

const NoOrder = () => (
  <View className="items-center justify-center p-20">
    <View className="mb-4 opacity-20">
      <Ban size={48} color="#9CA3AF" />
    </View>
    <Text className="text-base font-bold uppercase tracking-widest text-gray-400">Order not found</Text>
  </View>
);

const OrderShimmer = () => (
  <View className="gap-3 p-3">
    <ShimmerBox className="h-40 rounded-[36px]" />
    {[0, 1].map((i) => (
      <View key={i} className="gap-4 rounded-[28px] bg-white p-6">
        <ShimmerBox tone="gray100" className="h-5 w-32 rounded-md" />
        {[0, 1, 2].map((j) => (
          <View key={j} className="flex-row items-center gap-4">
            <View className="h-10 w-10 rounded-[14px] bg-gray-100" />
            <ShimmerBox tone="gray100" className="h-4 flex-1 rounded-md" />
            <View className="h-4 w-14 rounded-md bg-gray-100" />
          </View>
        ))}
      </View>
    ))}
  </View>
);
