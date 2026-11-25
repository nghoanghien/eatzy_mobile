import React, { type ReactNode } from "react";
import { Text, View } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { orderApi } from "@repo/api";
import { ShimmerBox } from "@repo/app-ui";
import { count, thousands, vnd } from "@repo/app-ui/kit";
import type { OrderResponse } from "@repo/types";
import { DollarSign, Receipt, User, UtensilsCrossed, type LucideIcon } from "@repo/ui";
import { quantityOf } from "../history/history";
import { netEarningOf, paymentOf } from "./driverOrder";
import { useCommissionRate } from "./useCommissionRate";

interface PartProps {
  icon: LucideIcon;
  title: string;
  aside?: string;
  isGreen?: boolean;
  children: ReactNode;
}

const Part = ({ icon: Icon, title, aside, isGreen, children }: PartProps) => (
  <View className={`rounded-[32px] border p-5 ${isGreen ? "border-lime-200 bg-lime-50" : "border-gray-100 bg-white"}`}>
    <View className="mb-3 flex-row items-center gap-3">
      <View className={`h-9 w-9 items-center justify-center rounded-2xl ${isGreen ? "bg-lime-200" : "bg-gray-100"}`}>
        <Icon size={18} color={isGreen ? "#4D7C0F" : "#6B7280"} strokeWidth={2.5} />
      </View>
      <Text className={`flex-1 text-base font-bold tracking-tight ${isGreen ? "text-lime-800" : "text-[#1A1A1A]"}`}>
        {title}
      </Text>
      {aside ? (
        <Text className="overflow-hidden rounded-xl bg-gray-100 px-2.5 py-1 text-[11px] font-bold text-gray-500">
          {aside}
        </Text>
      ) : null}
    </View>
    {children}
  </View>
);

const Line = ({ label, value, color = "text-[#1A1A1A]" }: { label: string; value: string; color?: string }) => (
  <View className="flex-row items-center justify-between py-1">
    <Text className="text-sm font-medium text-gray-500">{label}</Text>
    <Text className={`text-sm font-bold ${color}`}>{value}</Text>
  </View>
);

const Sum = ({ label, value, aside }: { label: string; value: number; aside?: string }) => (
  <View className="mt-3 flex-row items-end justify-between border-t border-gray-200/60 pt-3">
    <View>
      <Text className="mb-0.5 text-[10px] font-bold uppercase tracking-widest text-gray-400">{label}</Text>
      <Text className="text-2xl font-black tracking-tighter text-[#1A1A1A]">
        {thousands(value)}
        <Text className="text-sm font-bold text-lime-500"> đ</Text>
      </Text>
    </View>
    {aside ? (
      <Text className="overflow-hidden rounded-full bg-gray-100 px-3 py-1.5 text-xs font-bold text-gray-600">
        {aside}
      </Text>
    ) : null}
  </View>
);

/** Who it is for, what is in it, what the customer pays and what the driver gets out of it. */
export function OrderContent({ order }: { order: OrderResponse }) {
  const rate = useCommissionRate();
  const { data, isPending } = useQuery({
    queryKey: ["order-details", String(order.id)],
    queryFn: async () => (await orderApi.getOrderById(order.id)).data ?? null,
    meta: { skipGlobalError: true },
  });
  const full = data ?? order;
  const items = full.orderItems ?? [];
  const net = netEarningOf(full, rate);

  return (
    <View className="gap-3">
      <Part icon={User} title="Customer">
        <Text className="text-[15px] font-bold text-[#1A1A1A]">{full.customer?.name ?? "Eatzy customer"}</Text>
        <Text className="mt-0.5 text-[13px] font-medium text-gray-400">
          {full.customer?.phoneNumber ?? "No phone number"}
        </Text>
        {full.specialInstructions ? (
          <Text className="mt-3 rounded-2xl bg-amber-50 p-3 text-[13px] font-medium italic leading-[19px] text-amber-800">
            “{full.specialInstructions}”
          </Text>
        ) : null}
      </Part>

      <Part icon={UtensilsCrossed} title="Items" aside={items.length ? count(quantityOf(full), "item") : undefined}>
        {items.length === 0 && isPending ? (
          <ShimmerBox tone="gray100" className="h-10 rounded-2xl" />
        ) : (
          items.map((item) => (
            <View key={item.id} className="flex-row items-center gap-3 py-1.5">
              <View className="h-9 w-9 items-center justify-center rounded-xl bg-gray-100">
                <Text className="font-anton text-sm font-bold text-[#1A1A1A]">{item.quantity}x</Text>
              </View>
              <View className="flex-1">
                <Text className="text-sm font-bold text-[#1A1A1A]">{item.dish?.name}</Text>
                {item.orderItemOptions?.length ? (
                  <Text className="text-[11px] font-medium italic text-gray-400">
                    {item.orderItemOptions.map(({ menuOption }) => menuOption?.name).join(", ")}
                  </Text>
                ) : null}
              </View>
              <Text className="text-sm font-bold text-[#1A1A1A]">{vnd(item.priceAtPurchase)}</Text>
            </View>
          ))
        )}
      </Part>

      <Part icon={Receipt} title="Customer pays">
        <Line label="Subtotal" value={vnd(full.subtotal)} />
        <Line label="Delivery fee" value={vnd(full.deliveryFee)} />
        {full.discountAmount ? (
          <Line label="Promotion" value={`-${vnd(full.discountAmount)}`} color="text-red-500" />
        ) : null}
        <Sum label="Total" value={full.totalAmount} aside={paymentOf(full.paymentMethod)} />
      </Part>

      <Part icon={DollarSign} title="Your earnings" isGreen>
        <Line label="Delivery fee" value={vnd(full.deliveryFee)} />
        <Line
          label="Share of the platform"
          value={`-${vnd(Math.max(0, full.deliveryFee - net))}`}
          color="text-red-500"
        />
        <Sum label="You receive" value={net} />
      </Part>
    </View>
  );
}
