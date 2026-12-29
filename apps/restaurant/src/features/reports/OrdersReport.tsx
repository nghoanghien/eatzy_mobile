import React, { useMemo, useState } from "react";
import { Text, TextInput, View } from "react-native";
import { Columns } from "@repo/app-ui";
import { BarChart, Donut, Pill, count, dateTimeOf, thousands, vnd, type Tone } from "@repo/app-ui/kit";
import { CheckCircle, ChefHat, Clock, Package, Pressable, Search, Truck, XCircle, type LucideIcon } from "@repo/ui";
import type { ReportOrder } from "@/services/restaurant-api/reports";
import { orderMetrics } from "./orderMetrics";
import { Pair, Panel, Tile, Tiles } from "./ReportKit";

const PAYMENT: Record<string, { label: string; color: string }> = {
  COD: { label: "Cash", color: "#84CC16" },
  CASH: { label: "Cash", color: "#84CC16" },
  VNPAY: { label: "VNPay", color: "#1A1A1A" },
  SEPAY: { label: "Bank transfer", color: "#7C3AED" },
  WALLET: { label: "Eatzy Wallet", color: "#3B82F6" },
};

const STATES: Record<string, { label: string; tone: Tone; icon: LucideIcon; ink: string; back: string }> = {
  PENDING: { label: "Pending", tone: "amber", icon: Clock, ink: "#CA8A04", back: "bg-yellow-50" },
  PREPARING: { label: "Preparing", tone: "purple", icon: ChefHat, ink: "#9333EA", back: "bg-purple-50" },
  DRIVER_ASSIGNED: { label: "Driver assigned", tone: "blue", icon: Truck, ink: "#2563EB", back: "bg-blue-50" },
  READY: { label: "Ready", tone: "blue", icon: Package, ink: "#0891B2", back: "bg-cyan-50" },
  PICKED_UP: { label: "Picked up", tone: "amber", icon: Truck, ink: "#EA580C", back: "bg-orange-50" },
  ARRIVED: { label: "Arrived", tone: "amber", icon: Truck, ink: "#EA580C", back: "bg-orange-50" },
  DELIVERED: { label: "Delivered", tone: "green", icon: CheckCircle, ink: "#16A34A", back: "bg-green-50" },
  CANCELLED: { label: "Cancelled", tone: "red", icon: XCircle, ink: "#DC2626", back: "bg-red-50" },
  REJECTED: { label: "Rejected", tone: "red", icon: XCircle, ink: "#DC2626", back: "bg-red-50" },
};
const stateOf = (status: string) =>
  STATES[status] ?? { label: status, tone: "gray" as Tone, icon: Clock, ink: "#4B5563", back: "bg-gray-50" };

const STEP = 10;

export function OrdersReport({ orders, onOpen }: { orders: ReportOrder[]; onOpen: (id: number) => void }) {
  const [search, setSearch] = useState("");
  const [shown, setShown] = useState(STEP);
  const stats = useMemo(() => orderMetrics(orders), [orders]);
  const slices = useMemo(() => {
    const parts = new Map<string, { label: string; value: number; color: string }>();
    for (const { label: method, count: value } of stats.methods) {
      const { label, color } = PAYMENT[method.toUpperCase()] ?? { label: method, color: "#9CA3AF" };
      parts.set(label, { label, color, value: (parts.get(label)?.value ?? 0) + value });
    }
    return [...parts.values()].sort((a, b) => b.value - a.value);
  }, [stats]);
  const peak = stats.hours.reduce((best, hour) => (hour.count > best.count ? hour : best), stats.hours[0]!);
  const found = useMemo(() => {
    const wanted = search.trim().toLowerCase();
    return orders
      .filter(
        ({ orderCode, customerName }) =>
          !wanted || orderCode.toLowerCase().includes(wanted) || customerName.toLowerCase().includes(wanted),
      )
      .sort((a, b) => Date.parse(b.orderTime) - Date.parse(a.orderTime));
  }, [orders, search]);

  return (
    <View className="gap-2">
      <Tiles>
        <Tile look="black" label="Total orders" value={thousands(stats.total)} note="In this period" />
        <Tile label="Completed" value={thousands(stats.delivered)} note="Delivered" />

        <Tile
          label="Cancelled"
          value={thousands(stats.cancelled)}
          note={`${((stats.cancelled / Math.max(1, stats.total)) * 100).toFixed(1)}% of all`}
        />
        <Tile look="lime" label="Settled GMV" value={vnd(stats.gmv)} note="Delivered and paid" />
      </Tiles>
      <Pair>
        <Panel title="Payment methods">
          <Donut slices={slices} center={thousands(stats.total)} caption={stats.total === 1 ? "order" : "orders"} />
        </Panel>
        <Panel title="Orders by hour">
          <View className="grow justify-center gap-4">
            <BarChart
              bars={stats.hours.map(({ label, count: value }) => ({ label: label.slice(0, 2), value }))}
              every={4}
              describe={({ label, value }) => `${label}:00 · ${count(value, "order")}`}
            />
            {peak.count > 0 ? (
              <Text className="text-center text-xs font-medium text-gray-400">
                Busiest at {peak.label}, with {count(peak.count, "order")}
              </Text>
            ) : null}
          </View>
        </Panel>
      </Pair>
      <Panel title="All orders" aside={<Text className="text-xs font-semibold text-gray-400">{found.length}</Text>}>
        <View className="h-12 flex-row items-center rounded-2xl border border-gray-200 bg-white px-3.5">
          <Search size={16} color="#9CA3AF" />
          <TextInput
            value={search}
            onChangeText={(text) => {
              setSearch(text);
              setShown(STEP);
            }}
            placeholder="Search number or customer"
            placeholderTextColor="#9CA3AF"
            autoCorrect={false}
            className="h-full flex-1 px-2.5 text-sm font-semibold text-gray-900"
          />
        </View>
        <View className="gap-2.5">
          <Columns gap={10}>
            {found.slice(0, shown).map((order) => {
              const { label, tone, icon: Icon, ink, back } = stateOf(order.status);
              return (
                <Pressable
                  key={order.id}
                  onPress={() => onOpen(Number(order.id))}
                  accessibilityRole="button"
                  className="flex-row items-center gap-3 rounded-[24px] bg-gray-200/40 p-4 active:scale-[0.98]"
                >
                  <View className={`h-10 w-10 items-center justify-center rounded-xl ${back}`}>
                    <Icon size={18} color={ink} />
                  </View>
                  <View className="flex-1">
                    <Text numberOfLines={1} className="text-sm font-bold tracking-tight text-[#1A1A1A]">
                      {order.customerName}
                    </Text>
                    <Text numberOfLines={1} className="mt-0.5 text-xs font-medium text-gray-400">
                      {dateTimeOf(order.orderTime)}
                    </Text>
                  </View>
                  <View className="items-end gap-1">
                    <Text className="text-sm font-bold tracking-tight text-lime-600">{vnd(order.totalAmount)}</Text>
                    <Pill label={label} tone={tone} />
                  </View>
                </Pressable>
              );
            })}
          </Columns>
          {found.length === 0 ? (
            <Text className="py-6 text-center text-sm font-medium text-gray-400">No orders found</Text>
          ) : null}
          {found.length > shown ? (
            <Pressable
              onPress={() => setShown((n) => n + 2 * STEP)}
              accessibilityRole="button"
              className="h-11 items-center justify-center rounded-2xl bg-gray-100 active:scale-[0.98]"
            >
              <Text className="text-[13px] font-bold text-gray-600">Show more ({found.length - shown})</Text>
            </Pressable>
          ) : null}
        </View>
      </Panel>
    </View>
  );
}
