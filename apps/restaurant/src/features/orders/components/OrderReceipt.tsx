import React, { type ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";
import { count, vnd } from "@repo/app-ui/kit";
import { Bike, MapPin, MessageSquare, Package, Ticket, type LucideIcon } from "@repo/ui";
import type { OrderItem, RestaurantOrder } from "../types/order.types";

const STATES: Record<string, string> = {
  PENDING: "Pending",
  PREPARING: "Preparing",
  DRIVER_ASSIGNED: "Driver assigned",
  READY: "Ready",
  PICKED_UP: "Picked up",
  ARRIVED: "Arrived",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
  REJECTED: "Rejected",
};
export const stateName = (order: RestaurantOrder) => STATES[order.rawOrderStatus] ?? order.rawOrderStatus;

const money = (value: number | null) => (value === null ? "Pending" : vnd(value));

export const optionsText = ({ options }: OrderItem) =>
  [options?.variant, ...(options?.addons ?? [])]
    .flatMap((option) => (option ? [option.price > 0 ? `${option.name} (+${vnd(option.price)})` : option.name] : []))
    .join(", ");

/** The whole order, as on the web: figures, the way it goes, what is in it and what the store earns with it. */
export function OrderReceipt({ order }: { order: RestaurantOrder }) {
  const quantity = order.items.reduce((sum, item) => sum + item.quantity, 0);
  return (
    <>
      <View className="flex-row items-center rounded-[28px] bg-[#111827] py-5" style={styles.figures}>
        <Figure label="Earning" value={money(order.restaurantNetEarning)} tone="text-primary" />
        <View className="h-8 w-px bg-white/10" />
        <Figure label="Quantity" value={count(quantity, "item")} />
        <View className="h-8 w-px bg-white/10" />
        <Figure label="Status" value={stateName(order)} />
      </View>

      {order.cancellationReason ? (
        <View className="rounded-[28px] border border-red-100 bg-red-50 p-5">
          <Text className="font-anton text-lg font-bold uppercase text-red-700">Order cancelled</Text>
          <Text className="mt-1 text-sm font-medium leading-5 text-red-600">{order.cancellationReason}</Text>
        </View>
      ) : null}

      <Section icon={MapPin} title="Delivery route">
        <View className="mt-5 flex-row gap-4">
          <View className="items-center">
            <View className="h-8 w-8 items-center justify-center rounded-full bg-lime-100">
              <View className="h-2.5 w-2.5 rounded-full bg-primary" />
            </View>
            <View className="my-1 flex-1 justify-between">
              {Array.from({ length: 6 }, (_, i) => (
                <View key={i} className="h-[3px] w-[3px] rounded-full bg-gray-300" />
              ))}
            </View>
            <View className="h-8 w-8 items-center justify-center rounded-full bg-red-100">
              <MapPin size={16} color="#EF4444" />
            </View>
          </View>
          <View className="flex-1 gap-5">
            <Stop
              label="Customer"
              tone="text-primary"
              text={order.customer.name || "Guest"}
              note={order.customer.phoneNumber}
            />
            <Stop
              label="Deliver to"
              tone="text-red-500"
              text={order.deliveryLocation.address || "No address"}
              note={order.deliveryLocation.distance}
            />
          </View>
        </View>
      </Section>

      {order.driver ? (
        <View className="flex-row items-center gap-4 rounded-[28px] border-2 border-blue-100 bg-blue-50 p-4">
          <View className="h-12 w-12 items-center justify-center rounded-2xl bg-blue-500">
            <Bike size={24} color="#FFFFFF" />
          </View>
          <View className="flex-1">
            <Text className="text-[10px] font-bold uppercase tracking-wider text-blue-500">
              {order.driverAcceptance === "pending" ? "Awaiting driver" : "Driver accepted"}
            </Text>
            <Text numberOfLines={1} className="text-sm font-bold leading-5 text-[#1A1A1A]">
              {order.driver.name}
            </Text>
            {order.driver.vehiclePlate || order.driver.phoneNumber ? (
              <Text className="text-xs font-semibold text-blue-400">
                {[order.driver.vehiclePlate, order.driver.phoneNumber].filter(Boolean).join(" · ")}
              </Text>
            ) : null}
          </View>
        </View>
      ) : null}

      {order.customerNotes ? (
        <Section icon={MessageSquare} title="Customer note">
          <Text className="mt-3 text-sm font-medium leading-[22px] text-gray-600">{order.customerNotes}</Text>
        </Section>
      ) : null}

      <Section
        icon={Package}
        title="Order items"
        aside={
          <View className="rounded-lg bg-[#1A1A1A] px-3 py-1">
            <Text className="text-xs font-bold text-white">{count(quantity, "item")}</Text>
          </View>
        }
      >
        <View className="mt-2">
          {order.items.map((item) => (
            <View key={item.id} className="flex-row items-center gap-3.5 py-3">
              <View className="h-10 w-10 items-center justify-center rounded-[14px] bg-gray-100">
                <Text className="font-anton text-lg font-bold leading-[26px] text-[#1A1A1A]">{item.quantity}x</Text>
              </View>
              <View className="flex-1">
                <Text numberOfLines={2} className="text-sm font-bold leading-[19px] text-[#1A1A1A]">
                  {item.name}
                </Text>
                {optionsText(item) ? (
                  <Text numberOfLines={2} className="mt-0.5 text-[11px] font-medium italic leading-4 text-gray-400">
                    {optionsText(item)}
                  </Text>
                ) : null}
              </View>
              <Text className="text-sm font-bold text-[#1A1A1A]">{vnd(item.price * item.quantity)}</Text>
            </View>
          ))}
        </View>
        <View className="my-3 h-px bg-gray-100" />
        <View className="gap-3 px-1">
          <Line label="Subtotal" value={vnd(order.subtotal)} />
          <Line label="Delivery fee" value={vnd(order.fee)} />
          {order.discount > 0 ? (
            <View className="flex-row items-center justify-between">
              <View className="flex-row items-center gap-1.5">
                <Ticket size={14} color="#EF4444" />
                <Text className="text-sm font-bold text-red-500">Promotion</Text>
              </View>
              <Text className="text-sm font-bold text-red-500">-{vnd(order.discount)}</Text>
            </View>
          ) : null}
        </View>
        <View className="my-3.5 h-px bg-gray-100" />
        <View className="flex-row items-center justify-between px-1">
          <Text className="text-base font-bold text-[#1A1A1A]">Total payment</Text>
          <Text className="font-anton text-[26px] leading-[36px] text-primary">{vnd(order.total)}</Text>
        </View>
      </Section>

      <View className="rounded-[32px] bg-[#1A1A1A] p-5" style={styles.audit}>
        <Text className="font-anton text-xs font-bold uppercase tracking-widest text-white/40">Payment audit</Text>
        <View className="mt-5 gap-3.5">
          <AuditLine label="Gross subtotal" value={vnd(order.subtotal)} tone="text-white/70" />
          <AuditLine
            label="Commission"
            value={order.restaurantCommissionAmount === null ? "Pending" : `-${vnd(order.restaurantCommissionAmount)}`}
            tone="text-red-400"
          />
        </View>
        <View className="my-4 h-px bg-white/10" />
        <View className="flex-row items-end justify-between gap-3">
          <View className="flex-1">
            <Text className="text-[10px] font-black uppercase tracking-widest text-primary">Your net income</Text>
            <Text className="font-anton text-[30px] font-bold leading-[42px] text-white">
              {money(order.restaurantNetEarning)}
            </Text>
          </View>
          <View className="mb-1.5 rounded-xl bg-primary px-3 py-1.5">
            <Text className="text-[10px] font-bold uppercase tracking-widest text-black">{stateName(order)}</Text>
          </View>
        </View>
      </View>
    </>
  );
}

function Figure({ label, value, tone = "text-white" }: { label: string; value: string; tone?: string }) {
  return (
    <View className="flex-1 items-center px-1.5">
      <Text className="mb-0.5 text-[9px] font-semibold uppercase tracking-widest text-white/50">{label}</Text>
      <Text numberOfLines={1} className={`font-anton text-lg font-bold leading-[26px] ${tone}`}>
        {value}
      </Text>
    </View>
  );
}

interface SectionProps {
  icon: LucideIcon;
  title: string;
  aside?: ReactNode;
  children: ReactNode;
}

function Section({ icon: Icon, title, aside, children }: SectionProps) {
  return (
    <View className="rounded-[32px] border-2 border-gray-200 bg-white p-5">
      <View className="flex-row items-center gap-3">
        <View className="h-10 w-10 items-center justify-center rounded-2xl bg-gray-100">
          <Icon size={20} color="#9CA3AF" />
        </View>
        <Text className="flex-1 font-anton text-xl font-bold uppercase leading-[28px] text-[#1A1A1A]">{title}</Text>
        {aside}
      </View>
      {children}
    </View>
  );
}

function Stop({ label, tone, text, note }: { label: string; tone: string; text: string; note?: string }) {
  return (
    <View>
      <Text className={`mb-0.5 text-[11px] font-bold uppercase tracking-wide ${tone}`}>{label}</Text>
      <Text numberOfLines={3} className="text-sm font-bold leading-[19px] text-[#1A1A1A]">
        {text}
      </Text>
      {note ? <Text className="mt-0.5 text-xs font-medium text-gray-500">{note}</Text> : null}
    </View>
  );
}

const Line = ({ label, value }: { label: string; value: string }) => (
  <View className="flex-row items-center justify-between">
    <Text className="text-sm font-medium text-gray-500">{label}</Text>
    <Text className="text-sm font-bold text-gray-900">{value}</Text>
  </View>
);

const AuditLine = ({ label, value, tone }: { label: string; value: string; tone: string }) => (
  <View className="flex-row items-center justify-between">
    <Text className={`text-xs font-bold uppercase tracking-wider ${tone}`}>{label}</Text>
    <Text className={`text-sm font-bold ${tone}`}>{value}</Text>
  </View>
);

const styles = StyleSheet.create({
  figures: { boxShadow: "0 10px 20px rgba(0,0,0,0.08)" },
  audit: { boxShadow: "0 16px 32px rgba(0,0,0,0.16)" },
});
