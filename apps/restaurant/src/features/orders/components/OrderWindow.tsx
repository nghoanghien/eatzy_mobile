import React, { type ReactNode } from "react";
import { Linking, StyleSheet, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { EmptyState, ShimmerBox } from "@repo/app-ui";
import { count, dateOf, dateTimeOf, vnd, type SheetState } from "@repo/app-ui/kit";
import {
  AlertCircle,
  Ban,
  Banknote,
  Bike,
  CheckCircle,
  Clock,
  MapPin,
  MessageSquare,
  Package,
  Pressable,
  ShieldCheck,
  Store,
  User,
  type LucideIcon,
} from "@repo/ui";
import { useRestaurantIdentity } from "@/features/auth/hooks/useRestaurantIdentity";
import { DetailsWindow, PlainCard, WindowCard, WindowLine, type Badge } from "@/shared/DetailsWindow";
import type { RestaurantOrder } from "../types/order.types";
import { optionsText, stateName } from "./OrderReceipt";

const LABEL = "text-[10px] font-bold uppercase leading-[14px] text-gray-400";

const METHODS: Record<string, { name: string; box: string; text: string }> = {
  COD: { name: "Cash", box: "bg-lime-100", text: "text-primary" },
  CASH: { name: "Cash", box: "bg-lime-100", text: "text-primary" },
  VNPAY: { name: "VNPay", box: "bg-blue-100", text: "text-blue-700" },
  SEPAY: { name: "Bank transfer", box: "bg-violet-100", text: "text-violet-700" },
  WALLET: { name: "Wallet", box: "bg-purple-100", text: "text-purple-700" },
};

const LOOKS: Partial<Record<RestaurantOrder["status"], Pick<Badge, "icon" | "tone">>> = {
  pending: { icon: Clock, tone: "yellow" },
  in_progress: { icon: Clock, tone: "blue" },
  waiting_driver: { icon: Bike, tone: "lime" },
  picked: { icon: Bike, tone: "lime" },
  completed: { icon: CheckCircle, tone: "lime" },
  cancelled: { icon: AlertCircle, tone: "red" },
};

interface OrderWindowProps {
  sheet: SheetState;
  /** Not there yet while it loads. */
  order: RestaurantOrder | null;
  id?: string;
  /** It could not be loaded. */
  onRetry?: () => void;
  footer?: ReactNode;
}

/** One order on a tablet, in the window that the web has for it. */
export function OrderWindow({ sheet, order, id = "", onRetry, footer }: OrderWindowProps) {
  return (
    <DetailsWindow
      sheet={sheet}
      title="Order details"
      id={`#${order?.code ?? id}`}
      time={order ? dateTimeOf(order.createdAt) : undefined}
      badge={order ? { label: stateName(order), ...(LOOKS[order.status] ?? { icon: Clock, tone: "gray" }) } : undefined}
      footer={footer}
    >
      {order ? (
        <Contents order={order} />
      ) : onRetry ? (
        <EmptyState
          className="py-16"
          icon={Ban}
          title="Order not found"
          description="It could not be loaded."
          buttonText="Try again"
          onButtonPress={onRetry}
        />
      ) : (
        <Waiting />
      )}
    </DetailsWindow>
  );
}

function Contents({ order }: { order: RestaurantOrder }) {
  const { restaurant } = useRestaurantIdentity();
  const quantity = order.items.reduce((sum, item) => sum + item.quantity, 0);
  const isOff = order.status === "cancelled";
  const { driver } = order;
  const method = METHODS[order.paymentMethod ?? ""] ?? {
    name: order.paymentMethod ?? "Unknown",
    box: "bg-gray-100",
    text: "text-gray-700",
  };
  return (
    <>
      {isOff ? (
        <View className="flex-row items-center gap-3 rounded-[32px] border border-red-100 bg-red-50 p-4">
          <View className="h-8 w-8 items-center justify-center rounded-full bg-red-100">
            <AlertCircle size={16} color="#EF4444" />
          </View>
          <Text className="flex-1 text-xs font-medium leading-[19px] text-red-600">
            <Text className="font-bold">Order cancelled. </Text>
            {order.cancellationReason || "It was cancelled or rejected."}
          </Text>
        </View>
      ) : null}

      <View className="flex-row gap-5">
        <PlainCard className="flex-1 rounded-[36px] p-5">
          <Person icon={User} role="Customer" name={order.customer.name || "Guest"} />
          <Phone name={order.customer.name} phone={order.customer.phoneNumber} />
        </PlainCard>
        <PlainCard className="flex-1 rounded-[36px] p-5">
          {driver ? (
            <>
              <Person icon={Bike} role="Driver" name={driver.name} />
              <View className="flex-row items-center">
                <View className="flex-1">
                  <Text className={LABEL}>{driver.vehiclePlate ? "Vehicle" : "Status"}</Text>
                  <Text numberOfLines={1} className="mt-0.5 text-xs font-bold text-[#1A1A1A]">
                    {driver.vehiclePlate ||
                      (order.driverAcceptance === "pending" ? "Awaiting acceptance" : "Driver accepted")}
                  </Text>
                </View>
                <View className="mx-4 h-8 w-px bg-gray-100" />
                <View className="flex-1">
                  <Phone name={driver.name} phone={driver.phoneNumber} />
                </View>
              </View>
            </>
          ) : (
            <View className="flex-1 items-center justify-center">
              <View className="mb-2 h-10 w-10 items-center justify-center rounded-2xl bg-gray-100">
                <Store size={20} color="#6B7280" />
              </View>
              <Text className="text-sm font-bold text-gray-400">No driver assigned</Text>
              <Text className="mt-0.5 text-center text-xs text-gray-400">
                {isOff ? "Cancelled before one was found" : "There is no driver in this order"}
              </Text>
            </View>
          )}
        </PlainCard>
      </View>

      <WindowCard icon={MapPin} title="Delivery Route">
        <View className="flex-row gap-4 p-5">
          <View className="items-center">
            <View className="h-8 w-8 items-center justify-center rounded-full bg-lime-100">
              <View className="h-2.5 w-2.5 rounded-full bg-primary" />
            </View>
            <View className="my-1 flex-1 justify-between">
              {Array.from({ length: 7 }, (_, i) => (
                <View key={i} className="h-[2px] w-[2px] rounded-full bg-gray-300" />
              ))}
            </View>
            <View className="h-8 w-8 items-center justify-center rounded-full bg-red-100">
              <MapPin size={16} color="#EF4444" />
            </View>
          </View>
          <View className="flex-1 gap-6 py-0.5">
            <View>
              <Text className="mb-1 text-xs font-bold uppercase tracking-wide text-primary">Pick up</Text>
              <Text numberOfLines={1} className="text-base font-bold text-[#1A1A1A]">
                {restaurant?.name ?? "Your store"}
              </Text>
              <Text numberOfLines={1} className="mt-0.5 text-xs font-medium text-gray-500">
                {restaurant?.address}
              </Text>
            </View>
            <View>
              <Text className="mb-1 text-xs font-bold uppercase tracking-wide text-red-500">Drop off</Text>
              <Text numberOfLines={2} className="text-base font-bold leading-[22px] text-[#1A1A1A]">
                {order.deliveryLocation.address || "No address"}
              </Text>
              {order.deliveryLocation.distance ? (
                <Text className="mt-0.5 text-xs font-medium text-gray-500">{order.deliveryLocation.distance}</Text>
              ) : null}
            </View>
          </View>
        </View>
      </WindowCard>

      <LinearGradient colors={["#F7FEE7", "#FFFFFF"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.banner}>
        <View className="h-8 w-8 items-center justify-center rounded-full bg-lime-100">
          <ShieldCheck size={16} color="#78C841" />
        </View>
        <Text className="flex-1 text-xs font-medium leading-[19px] text-primary">
          This order is protected by Eatzy Guarantee.
        </Text>
      </LinearGradient>

      {order.customerNotes ? (
        <WindowCard icon={MessageSquare} title="Customer Note">
          <Text className="px-6 py-5 text-sm font-medium leading-[22px] text-gray-600">{order.customerNotes}</Text>
        </WindowCard>
      ) : null}

      <WindowCard
        icon={Package}
        title="Order Items"
        isLarge
        aside={
          <View className="rounded-full bg-[#1A1A1A] px-3 py-1">
            <Text className="text-xs font-bold text-white">{count(quantity, "item")}</Text>
          </View>
        }
      >
        <View className="p-2">
          {order.items.map((item) => (
            <View key={item.id} className="flex-row items-center gap-4 p-4">
              <View className="h-10 w-10 items-center justify-center rounded-full bg-gray-100" style={styles.quantity}>
                <Text className="font-anton text-lg leading-[26px] text-[#1A1A1A]">{item.quantity}x</Text>
              </View>
              <View className="flex-1">
                <Text numberOfLines={2} className="text-sm font-bold text-[#1A1A1A]">
                  {item.name}
                </Text>
                <Text numberOfLines={2} className="mt-0.5 text-xs font-medium text-gray-400">
                  {optionsText(item) || "Standard option"}
                </Text>
              </View>
              <Text className="text-sm font-bold text-[#1A1A1A]">{vnd(item.price * item.quantity)}</Text>
            </View>
          ))}
        </View>
        <View className="gap-3 border-t border-gray-100 bg-gray-50/50 p-6">
          <WindowLine label="Subtotal" value={vnd(order.subtotal)} />
          <WindowLine label="Delivery Fee" value={vnd(order.fee)} />
          {order.discount > 0 ? <WindowLine label="Discount" value={`-${vnd(order.discount)}`} isRed /> : null}
          <WindowLine
            label={
              <View className="flex-row items-center gap-2">
                <Text className="text-sm font-medium text-gray-500">Payment Method</Text>
                <View className={`rounded-full px-2 py-0.5 ${method.box}`}>
                  <Text className={`text-[10px] font-bold uppercase ${method.text}`}>{method.name}</Text>
                </View>
              </View>
            }
            value={method.name}
          />
          <LinearGradient
            colors={["rgba(209,213,219,0)", "rgba(209,213,219,0.6)", "rgba(209,213,219,0)"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.rule}
          />
          <View className="flex-row items-center justify-between">
            <View>
              <Text className="text-base font-bold text-[#1A1A1A]">Total Amount</Text>
              <View className="flex-row items-center gap-1.5">
                <Clock size={12} color="#9CA3AF" />
                <Text className="text-xs font-medium text-gray-400">{dateOf(order.createdAt)}</Text>
              </View>
            </View>
            <Text className="font-anton text-3xl leading-[42px] text-primary">{vnd(order.total)}</Text>
          </View>
        </View>
      </WindowCard>

      {isOff ? null : (
        <WindowCard icon={Banknote} title="Profit Information" isLarge>
          <View className="gap-3 p-6">
            <WindowLine label="Food Subtotal" value={vnd(order.subtotal)} />
            <WindowLine
              label="Settled Commission"
              value={
                order.restaurantCommissionAmount === null
                  ? "Pending settlement"
                  : `-${vnd(order.restaurantCommissionAmount)}`
              }
              isRed
            />
            <View className="my-1 h-px bg-gray-100" />
            <View className="flex-row items-center justify-between">
              <Text className="text-base font-bold text-[#1A1A1A]">Net Income</Text>
              <Text className="font-anton text-2xl leading-[34px] text-primary">
                {order.restaurantNetEarning === null ? "Pending settlement" : vnd(order.restaurantNetEarning)}
              </Text>
            </View>
          </View>
        </WindowCard>
      )}
    </>
  );
}

const Person = ({ icon: Icon, role, name }: { icon: LucideIcon; role: string; name: string }) => (
  <>
    <View className="mb-4 flex-row items-center gap-3">
      <View className="h-10 w-10 items-center justify-center rounded-2xl border border-gray-200 bg-gray-100">
        <Icon size={20} color="#9CA3AF" />
      </View>
      <View className="flex-1">
        <Text className="text-xs font-bold uppercase tracking-wider text-gray-400">{role}</Text>
        <Text numberOfLines={1} className="text-base font-bold leading-[22px] text-[#1A1A1A]">
          {name}
        </Text>
      </View>
    </View>
    <View className="mb-3 h-px bg-gray-100" />
  </>
);

/** A tap calls them. */
const Phone = ({ name, phone }: { name: string; phone?: string }) => (
  <Pressable
    onPress={() => void Linking.openURL(`tel:${phone}`)}
    disabled={!phone}
    accessibilityRole={phone ? "button" : "text"}
    accessibilityLabel={phone ? `Call ${name}` : undefined}
    className="active:opacity-60"
  >
    <Text className={LABEL}>Phone</Text>
    <Text className="mt-0.5 text-xs font-bold text-[#1A1A1A]">{phone || "No phone provided"}</Text>
  </Pressable>
);

const Waiting = () => (
  <>
    <View className="flex-row gap-5">
      <ShimmerBox tone="gray100" className="h-[136px] flex-1 rounded-[36px]" />
      <ShimmerBox tone="gray100" className="h-[136px] flex-1 rounded-[36px]" />
    </View>
    <ShimmerBox tone="gray100" className="h-[220px] rounded-[36px]" />
    <ShimmerBox tone="gray100" className="h-[300px] rounded-[40px]" />
  </>
);

const styles = StyleSheet.create({
  banner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 16,
    borderRadius: 32,
    borderWidth: 1,
    borderColor: "rgba(236,252,203,0.5)",
  },
  quantity: { boxShadow: "0 1px 2px rgba(0,0,0,0.05)" },
  rule: { height: 1, marginVertical: 4 },
});
