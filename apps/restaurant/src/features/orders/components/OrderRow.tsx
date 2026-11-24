import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { ShimmerBox, ShimmerEnter } from "@repo/app-ui";
import { count, timeOf, vnd } from "@repo/app-ui/kit";
import { MapPin, Package, Pressable, User, XCircle, type LucideIcon } from "@repo/ui";
import type { RestaurantOrder } from "../types/order.types";

/** Without the zip code, which nobody needs on the way. */
const shortAddress = (address = "") =>
  address
    .replace(/,\s*\d{5}\s*(?=,|$)/g, "")
    .replace(/\b\d{5}\b\s*,?\s*/g, "")
    .replace(/,\s*,/g, ",")
    .trim()
    .replace(/^,|,$/g, "");

const MICRO = "text-[9px] font-black uppercase leading-[12px] tracking-widest text-gray-400";

interface OrderRowProps {
  order: RestaurantOrder;
  onPress: (order: RestaurantOrder) => void;
  /** In place of what the customer pays. */
  figure?: { label: string; value: number | null; isMuted?: boolean };
  /** Under the number of the order. */
  note?: string;
  ribbon?: { text: string; icon: LucideIcon; tone: "blue" | "red" } | null;
}

/** An order in a list, the same in the kitchen and in the history: who, where to, what and how much. */
export const OrderRow = React.memo(function OrderRow({ order, onPress, figure, note, ribbon }: OrderRowProps) {
  const quantity = order.items.reduce((sum, item) => sum + item.quantity, 0);
  const { label, value, isMuted } = figure ?? { label: "Total", value: order.total };
  return (
    <Pressable
      onPress={() => onPress(order)}
      accessibilityRole="button"
      accessibilityLabel={`Order ${order.code}, ${order.customer.name}, ${vnd(order.total)}`}
      className="active:scale-[0.98]"
    >
      <View className="rounded-[36px] border border-gray-50 bg-white p-4" style={styles.card}>
        <View className="mb-2 flex-row items-center justify-between gap-3">
          <View className="flex-1 flex-row items-center gap-2.5">
            <View className="h-10 w-10 items-center justify-center rounded-2xl bg-gray-100">
              <User size={20} color="#6B7280" />
            </View>
            <View className="flex-1">
              <Text className={MICRO}>Customer</Text>
              <Text numberOfLines={1} className="text-[15px] font-extrabold leading-5 tracking-tight text-[#1A1A1A]">
                {order.customer.name || "Guest"}
              </Text>
            </View>
          </View>
          <View className="items-end self-start pt-1">
            <Text className="text-[11px] font-bold text-gray-400">#{order.code}</Text>
            <Text className="text-[10px] font-semibold text-gray-400/80">{note ?? timeOf(order.createdAt)}</Text>
          </View>
        </View>

        <View className="mb-3 flex-row items-center gap-2 pr-4">
          <View className="h-6 w-6 items-center justify-center rounded-full bg-lime-50">
            <MapPin size={12} color="#84CC16" />
          </View>
          <Text numberOfLines={1} className="flex-1 text-xs font-bold text-gray-500">
            {shortAddress(order.deliveryLocation.address)}
          </Text>
        </View>

        <View className="flex-row items-end justify-between gap-4 border-t border-gray-100 pt-2.5">
          <View className="flex-1">
            <View className="mb-1 flex-row items-center gap-2">
              <Text className={MICRO}>Items</Text>
              <View className="rounded-md bg-gray-400 px-1.5 py-px">
                <Text className="text-[9px] font-black leading-[13px] text-white">{count(quantity, "item")}</Text>
              </View>
            </View>
            <Text numberOfLines={1} className="text-[11px] font-medium italic text-gray-400">
              {order.items.map((item) => `${item.quantity}x ${item.name}`).join(", ")}
            </Text>
          </View>
          <View className="items-end">
            <Text className={MICRO}>{label}</Text>
            <Text
              className={`font-anton text-xl font-semibold leading-[27px] tracking-tight ${
                isMuted ? "text-gray-500" : "text-primary"
              }`}
            >
              {value === null ? "Pending" : vnd(value)}
            </Text>
          </View>
        </View>
      </View>
      {ribbon ? <Ribbon {...ribbon} /> : null}
    </Pressable>
  );
});

const RIBBON = { blue: { back: "#3B82F6", fold: "#1D4ED8" }, red: { back: "#DC2626", fold: "#991B1B" } };

/** Wrapped around the right edge of the card. */
function Ribbon({ text, icon: Icon, tone }: { text: string; icon: LucideIcon; tone: keyof typeof RIBBON }) {
  const { back, fold } = RIBBON[tone];
  return (
    <View pointerEvents="none" className="absolute -right-2 top-[52px] items-end">
      <View
        className="flex-row items-center gap-1.5 rounded-l-2xl border-y border-white/20 py-1 pl-3 pr-4"
        style={[styles.ribbon, { backgroundColor: back }]}
      >
        <Icon size={11} color="#FFFFFF" strokeWidth={3} />
        <Text className="font-anton text-[10px] font-bold uppercase leading-[15px] tracking-wider text-white">
          {text}
        </Text>
      </View>
      <View style={[styles.fold, { borderTopColor: fold }]} />
    </View>
  );
}

/** A driver was found for an order that is still in the kitchen. */
export const driverRibbon = (order: RestaurantOrder) =>
  order.driver
    ? {
        text: order.driverAcceptance === "pending" ? "Awaiting acceptance" : "Driver accepted",
        icon: Package,
        tone: "blue" as const,
      }
    : null;

export const cancelledRibbon = { text: "Cancelled", icon: XCircle, tone: "red" as const };

export function OrderRowShimmer({ index = 0 }: { index?: number }) {
  return (
    <ShimmerEnter index={index}>
      <View className="gap-3 rounded-[36px] border border-gray-50 bg-white p-4" style={styles.card}>
        <View className="flex-row items-center gap-2.5">
          <ShimmerBox className="h-10 w-10 rounded-2xl" />
          <View className="flex-1 gap-1.5">
            <ShimmerBox tone="gray100" className="h-2.5 w-14 rounded-md" />
            <ShimmerBox className="h-4 w-32 rounded-md" />
          </View>
          <ShimmerBox tone="gray100" className="h-4 w-12 rounded-md" />
        </View>
        <View className="flex-row items-center gap-2">
          <ShimmerBox tone="gray100" className="h-6 w-6 rounded-full" />
          <ShimmerBox tone="gray100" className="h-3.5 w-3/5 rounded-md" />
        </View>
        <View className="flex-row items-end justify-between border-t border-gray-100 pt-3">
          <View className="gap-1.5">
            <ShimmerBox tone="gray100" className="h-3 w-20 rounded-md" />
            <ShimmerBox tone="gray100" className="h-3 w-36 rounded-md" />
          </View>
          <ShimmerBox className="h-6 w-24 rounded-lg" />
        </View>
      </View>
    </ShimmerEnter>
  );
}

const styles = StyleSheet.create({
  card: { boxShadow: "0 4px 25px rgba(0,0,0,0.08)" },
  ribbon: { boxShadow: "0 4px 8px rgba(0,0,0,0.12)" },
  fold: {
    width: 0,
    height: 0,
    borderTopWidth: 8,
    borderRightWidth: 8,
    borderRightColor: "transparent",
  },
});
