import React, { type ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";
import { count, thousands, vnd } from "@repo/app-ui/kit";
import type { OrderResponse } from "@repo/types";
import { AlertCircle, CheckCircle, MapPin, Package, type LucideIcon } from "@repo/ui";
import { netEarningOf, paymentOf } from "@/features/orders/driverOrder";
import { useCommissionRate } from "@/features/orders/useCommissionRate";
import { auditOf, isDelivered, quantityOf } from "./history";

/** Everything about a trip that is over, for inside a sheet. The history and the wallet both show it. */
export function TripReport({ order }: { order: OrderResponse }) {
  const rate = useCommissionRate();
  const isDone = isDelivered(order);
  const net = isDone ? netEarningOf(order, rate) : 0;
  const { gross, commission, percent } = auditOf(order, net);

  return (
    <>
      <View className="flex-row rounded-[32px] bg-[#1A1A1A] px-2 py-5" style={styles.dark}>
        <Stat label="Income" value={vnd(net)} isGreen />
        <View className="w-px bg-white/10" />
        <Stat label="Distance" value={order.distance ? `${order.distance.toFixed(1)} km` : "--"} />
        <View className="w-px bg-white/10" />
        <Stat label="Order type" value="Food" />
      </View>

      {isDone ? null : (
        <View className="flex-row items-start gap-3 rounded-[32px] border border-red-100 bg-red-50 p-4">
          <View className="h-9 w-9 items-center justify-center rounded-2xl bg-red-100">
            <AlertCircle size={16} color="#EF4444" />
          </View>
          <View className="flex-1 pt-0.5">
            <Text className="text-sm font-bold text-red-600">Order cancelled</Text>
            <Text className="mt-0.5 text-xs font-medium leading-[18px] text-gray-500">
              {order.cancellationReason || "No reason was given."}
            </Text>
          </View>
        </View>
      )}

      <Box icon={MapPin} title="Delivery route">
        <View className="flex-row gap-4 p-5">
          <View className="items-center">
            <View className="h-8 w-8 items-center justify-center rounded-full bg-lime-100">
              <View className="h-2.5 w-2.5 rounded-full bg-primary" />
            </View>
            <View className="my-1.5 w-0 flex-1 border-l-2 border-dotted border-gray-300" />
            <View className="h-8 w-8 items-center justify-center rounded-full bg-red-100">
              <MapPin size={16} color="#EF4444" />
            </View>
          </View>
          <View className="flex-1 gap-6">
            <View>
              <Text className={`${MICRO} mb-1 text-primary`}>Restaurant</Text>
              <Text numberOfLines={1} className="text-sm font-bold text-[#1A1A1A]">
                {order.restaurant?.name}
              </Text>
              <Text numberOfLines={2} className="mt-0.5 text-xs font-medium text-gray-400">
                {order.restaurant?.address}
              </Text>
            </View>
            <View>
              <Text className={`${MICRO} mb-1 text-red-500`}>Delivery point</Text>
              <Text numberOfLines={3} className="text-sm font-bold leading-[19px] text-[#1A1A1A]">
                {order.deliveryAddress || "No address"}
              </Text>
            </View>
          </View>
        </View>
      </Box>

      <Box
        icon={Package}
        title="Order inventory"
        aside={
          <View className="rounded-lg bg-[#1A1A1A] px-3 py-1">
            <Text className="text-xs font-bold text-white">{count(quantityOf(order), "item")}</Text>
          </View>
        }
      >
        <View className="px-2 py-1">
          {(order.orderItems ?? []).map((item) => (
            <View key={item.id} className="flex-row items-center gap-3.5 p-3">
              <View className="h-9 w-9 items-center justify-center rounded-[14px] bg-gray-100">
                <Text className="font-anton text-base font-bold leading-[24px] text-[#1A1A1A]">{item.quantity}x</Text>
              </View>
              <View className="flex-1">
                <Text numberOfLines={2} className="text-sm font-bold leading-[19px] text-[#1A1A1A]">
                  {item.dish?.name}
                </Text>
                {item.orderItemOptions?.length ? (
                  <Text numberOfLines={2} className="mt-0.5 text-[11px] font-medium italic text-gray-400">
                    {item.orderItemOptions.map(({ menuOption }) => menuOption?.name).join(", ")}
                  </Text>
                ) : null}
              </View>
              <Text className="text-sm font-bold text-[#1A1A1A]">{vnd(item.priceAtPurchase)}</Text>
            </View>
          ))}
        </View>
        <View className="gap-3.5 rounded-b-[32px] border-t border-gray-100 bg-gray-50/50 p-5">
          <Line label="Subtotal" value={vnd(order.subtotal)} />
          <Line label="Delivery fee" value={vnd(order.deliveryFee)} />
          {order.discountAmount ? (
            <Line
              label={["Promotion", ...(order.vouchers ?? []).map(({ code }) => code)].join(" · ")}
              value={`-${vnd(order.discountAmount)}`}
              isMinus
            />
          ) : null}
          <Line label="Method" value={paymentOf(order.paymentMethod)} />
          <View className="h-px bg-gray-200/60" />
          <View className="flex-row items-center justify-between">
            <Text className="text-sm font-bold text-[#1A1A1A]">Total payable</Text>
            <Text className="font-anton text-[26px] leading-[36px] text-primary">{vnd(order.totalAmount)}</Text>
          </View>
        </View>
      </Box>

      {isDone ? (
        <View className="gap-4 rounded-[32px] bg-[#1A1A1A] p-6" style={styles.dark}>
          <View className="flex-row items-center justify-between">
            <Text className="font-anton text-lg font-bold uppercase leading-[26px] text-white">Payment audit</Text>
            <View className="flex-row items-center gap-1.5 rounded-full bg-lime-400/15 px-3 py-1.5">
              <CheckCircle size={12} color="#A3E635" strokeWidth={3} />
              <Text className="text-[11px] font-bold text-lime-400">Success</Text>
            </View>
          </View>
          <DarkLine label="Gross earnings" value={vnd(gross)} />
          <DarkLine label={`System commission (${percent}%)`} value={`-${vnd(commission)}`} isMinus />
          <View className="h-px bg-white/10" />
          <View className="flex-row items-end justify-between">
            <Text className="pb-1.5 text-sm font-bold text-white">Your net income</Text>
            <Text className="font-anton text-3xl leading-[42px] text-lime-400">
              {thousands(net)}
              <Text className="text-base"> đ</Text>
            </Text>
          </View>
        </View>
      ) : null}

      <Text className="py-2 text-center text-[10px] font-bold uppercase tracking-[2px] text-gray-300">
        End of report
      </Text>
    </>
  );
}

const MICRO = "text-[9px] font-black uppercase leading-[12px] tracking-widest";

const Stat = ({ label, value, isGreen }: { label: string; value: string; isGreen?: boolean }) => (
  <View className="flex-1 items-center gap-1 px-1">
    <Text className={`${MICRO} text-white/40`}>{label}</Text>
    <Text
      numberOfLines={1}
      className={`font-anton text-lg font-bold leading-[26px] ${isGreen ? "text-lime-400" : "text-white"}`}
    >
      {value}
    </Text>
  </View>
);

interface BoxProps {
  icon: LucideIcon;
  title: string;
  aside?: ReactNode;
  children: ReactNode;
}

const Box = ({ icon: Icon, title, aside, children }: BoxProps) => (
  <View className="rounded-[32px] border border-gray-100/60 bg-white" style={styles.box}>
    <View className="flex-row items-center gap-3 rounded-t-[32px] border-b border-gray-100 bg-gray-50/60 px-6 py-4">
      <Icon size={20} color="#9CA3AF" />
      <Text className="flex-1 text-base font-bold text-[#1A1A1A]">{title}</Text>
      {aside}
    </View>
    {children}
  </View>
);

const Line = ({ label, value, isMinus }: { label: string; value: string; isMinus?: boolean }) => (
  <View className="flex-row items-center justify-between gap-4">
    <Text numberOfLines={1} className={`shrink text-sm font-medium ${isMinus ? "text-red-500" : "text-gray-500"}`}>
      {label}
    </Text>
    <Text className={`text-sm font-bold ${isMinus ? "text-red-500" : "text-gray-900"}`}>{value}</Text>
  </View>
);

const DarkLine = ({ label, value, isMinus }: { label: string; value: string; isMinus?: boolean }) => (
  <View className="flex-row items-center justify-between">
    <Text className="text-sm font-medium text-white/50">{label}</Text>
    <Text className={`text-sm font-bold ${isMinus ? "text-red-400" : "text-white"}`}>{value}</Text>
  </View>
);

const styles = StyleSheet.create({
  box: { boxShadow: "0 4px 25px rgba(0,0,0,0.03)" },
  dark: { boxShadow: "0 8px 20px rgba(0,0,0,0.12)" },
});
