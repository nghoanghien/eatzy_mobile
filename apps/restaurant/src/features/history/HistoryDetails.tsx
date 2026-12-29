import React, { type ReactNode } from "react";
import { Linking, StyleSheet, Text, View } from "react-native";
import { useIsTablet } from "@repo/app-ui";
import { Sheet, count, dateTimeOf, vnd, type SheetState } from "@repo/app-ui/kit";
import {
  AlertCircle,
  Banknote,
  Bike,
  CheckCircle,
  Clock,
  MapPin,
  Package,
  Phone,
  Pressable,
  ShieldCheck,
  User,
  type LucideIcon,
} from "@repo/ui";
import { useRestaurantIdentity } from "@/features/auth/hooks/useRestaurantIdentity";
import { stateName } from "@/features/orders/components/OrderReceipt";
import { OrderWindow } from "@/features/orders/components/OrderWindow";
import type { RestaurantOrder } from "@/features/orders/types/order.types";

const MICRO = "text-[9px] font-black uppercase leading-[12px] tracking-widest";
const METHODS: Record<string, string> = {
  COD: "Cash",
  CASH: "Cash",
  VNPAY: "VNPay",
  SEPAY: "Bank transfer",
  WALLET: "Eatzy Wallet",
};

/** An order that is over: who, where to, what, and what the store earned with it. */
export function HistoryDetails({ sheet, order }: { sheet: SheetState; order: RestaurantOrder | null }) {
  const { restaurant } = useRestaurantIdentity();
  const isTablet = useIsTablet();
  if (!order) return null;
  if (isTablet) return <OrderWindow sheet={sheet} order={order} />;
  const isOff = order.status === "cancelled";
  const quantity = order.items.reduce((sum, item) => sum + item.quantity, 0);
  const StatusIcon = isOff ? AlertCircle : order.status === "completed" ? CheckCircle : Clock;

  return (
    <Sheet
      sheet={sheet}
      title="Order details"
      subtitle={`Order ID: #${order.code}`}
      height="88%"
      aside={
        <View
          className={`flex-row items-center gap-1.5 rounded-full px-3 py-1.5 ${isOff ? "bg-red-100" : "bg-lime-100"}`}
        >
          <StatusIcon size={14} color={isOff ? "#B91C1C" : "#4D7C0F"} strokeWidth={2.6} />
          <Text className={`text-xs font-extrabold ${isOff ? "text-red-700" : "text-lime-700"}`}>
            {stateName(order)}
          </Text>
        </View>
      }
    >
      {isOff ? (
        <View className="flex-row items-start gap-3 rounded-[32px] border border-red-100 bg-red-50 p-4">
          <View className="h-9 w-9 items-center justify-center rounded-2xl bg-red-100">
            <AlertCircle size={16} color="#EF4444" />
          </View>
          <View className="flex-1 pt-0.5">
            <Text className="text-sm font-bold text-red-600">Order cancelled</Text>
            <Text className="mt-0.5 text-xs font-medium leading-[18px] text-gray-500">
              {order.cancellationReason || "It was cancelled or rejected."}
            </Text>
          </View>
        </View>
      ) : null}

      <Person
        icon={User}
        role="Customer"
        name={order.customer.name || "Guest"}
        detail={order.customer.phoneNumber || "No phone number"}
        phone={order.customer.phoneNumber}
      />
      {order.driver ? (
        <Person
          icon={Bike}
          role="Driver"
          name={order.driver.name}
          detail={order.driver.vehiclePlate || order.driver.phoneNumber || "No vehicle details"}
          phone={order.driver.phoneNumber}
        />
      ) : (
        <Person
          icon={Bike}
          role="Driver"
          name="No driver assigned"
          detail={isOff ? "Cancelled before one was found" : "Not in the order"}
          isMuted
        />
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
              <Text className={`${MICRO} mb-1 text-primary`}>Pick up</Text>
              <Text numberOfLines={1} className="text-sm font-bold text-[#1A1A1A]">
                {restaurant?.name ?? "Your store"}
              </Text>
              <Text numberOfLines={2} className="mt-0.5 text-xs font-medium text-gray-400">
                {restaurant?.address}
              </Text>
            </View>
            <View>
              <Text className={`${MICRO} mb-1 text-red-500`}>Drop off</Text>
              <Text numberOfLines={3} className="text-sm font-bold leading-[19px] text-[#1A1A1A]">
                {order.deliveryLocation.address || "No address"}
              </Text>
            </View>
          </View>
        </View>
      </Box>

      <View className="flex-row items-center gap-3 rounded-[28px] border border-lime-100 bg-lime-50 p-3.5">
        <View className="h-7 w-7 items-center justify-center rounded-full bg-lime-100">
          <ShieldCheck size={16} color="#78C841" />
        </View>
        <Text className="flex-1 text-xs font-semibold text-primary">This order is protected by Eatzy Guarantee.</Text>
      </View>

      <Box
        icon={Package}
        title="Item details"
        aside={
          <View className="rounded-lg bg-[#1A1A1A] px-3 py-1">
            <Text className="text-xs font-bold text-white">{count(quantity, "item")}</Text>
          </View>
        }
      >
        <View className="px-2 py-1">
          {order.items.map((item) => (
            <View key={item.id} className="flex-row items-center gap-3.5 p-3">
              <View className="h-9 w-9 items-center justify-center rounded-[14px] bg-gray-100">
                <Text className="font-anton text-base font-bold leading-[24px] text-[#1A1A1A]">{item.quantity}x</Text>
              </View>
              <View className="flex-1">
                <Text numberOfLines={2} className="text-sm font-bold leading-[19px] text-[#1A1A1A]">
                  {item.name}
                </Text>
                <Text numberOfLines={2} className="mt-0.5 text-[11px] font-medium text-gray-400">
                  {item.options?.addons?.map(({ name }) => name).join(", ") || "Standard option"}
                </Text>
              </View>
              <Text className="text-sm font-bold text-[#1A1A1A]">{vnd(item.price * item.quantity)}</Text>
            </View>
          ))}
        </View>
        <View className="gap-3.5 border-t border-gray-100 bg-gray-50/50 p-5">
          <Line label="Subtotal" value={vnd(order.subtotal)} />
          <Line label="Delivery fee" value={vnd(order.fee)} />
          {order.discount > 0 ? <Line label="Promotion" value={`-${vnd(order.discount)}`} isMinus /> : null}
          <Line label="Method" value={METHODS[order.paymentMethod ?? ""] ?? order.paymentMethod ?? "Unknown"} />
          <View className="h-px bg-gray-200/60" />
          <View className="flex-row items-center justify-between">
            <View>
              <Text className="text-sm font-bold text-[#1A1A1A]">Total amount</Text>
              <Text className="mt-0.5 text-[11px] font-medium text-gray-400">{dateTimeOf(order.createdAt)}</Text>
            </View>
            <Text className="font-anton text-[26px] leading-[36px] text-primary">{vnd(order.total)}</Text>
          </View>
        </View>
      </Box>

      {isOff ? null : (
        <Box icon={Banknote} title="Profit breakdown">
          <View className="gap-3.5 p-5">
            <Line label="Food subtotal" value={vnd(order.subtotal)} />
            <Line
              label="Settled commission"
              value={
                order.restaurantCommissionAmount === null ? "Pending" : `-${vnd(order.restaurantCommissionAmount)}`
              }
              isMinus={order.restaurantCommissionAmount !== null}
            />
            <View className="h-px bg-gray-200/60" />
            <View className="flex-row items-center justify-between">
              <Text className="text-sm font-bold text-[#1A1A1A]">Net income</Text>
              <Text className="font-anton text-xl leading-[28px] text-primary">
                {order.restaurantNetEarning === null ? "Pending" : vnd(order.restaurantNetEarning)}
              </Text>
            </View>
          </View>
        </Box>
      )}
    </Sheet>
  );
}

interface PersonProps {
  icon: LucideIcon;
  role: string;
  name: string;
  detail: string;
  phone?: string;
  isMuted?: boolean;
}

function Person({ icon: Icon, role, name, detail, phone, isMuted }: PersonProps) {
  return (
    <View
      className="flex-row items-center gap-4 rounded-[32px] border border-gray-100/60 bg-white p-5"
      style={styles.box}
    >
      <View className="h-12 w-12 items-center justify-center rounded-[20px] border border-gray-100 bg-gray-50">
        <Icon size={24} color="#9CA3AF" />
      </View>
      <View className="flex-1">
        <Text className={`${MICRO} mb-1 text-gray-400`}>{role}</Text>
        <Text
          numberOfLines={1}
          className={`text-base font-bold leading-[21px] ${isMuted ? "text-gray-400" : "text-[#1A1A1A]"}`}
        >
          {name}
        </Text>
        <Text numberOfLines={1} className="mt-0.5 text-xs font-medium text-gray-500">
          {detail}
        </Text>
      </View>
      {phone ? (
        <Pressable
          onPress={() => void Linking.openURL(`tel:${phone}`)}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={`Call ${name}`}
          className="h-10 w-10 items-center justify-center rounded-full border border-lime-100 bg-lime-50 active:scale-95"
        >
          <Phone size={16} color="#65A30D" />
        </Pressable>
      ) : null}
    </View>
  );
}

interface BoxProps {
  icon: LucideIcon;
  title: string;
  aside?: ReactNode;
  children: ReactNode;
}

function Box({ icon: Icon, title, aside, children }: BoxProps) {
  return (
    <View className="rounded-[32px] border border-gray-100/60 bg-white" style={styles.box}>
      <View className="flex-row items-center gap-3 rounded-t-[32px] border-b border-gray-100 bg-gray-50/60 px-6 py-4">
        <Icon size={20} color="#9CA3AF" />
        <Text className="flex-1 text-base font-bold text-[#1A1A1A]">{title}</Text>
        {aside}
      </View>
      {children}
    </View>
  );
}

const Line = ({ label, value, isMinus }: { label: string; value: string; isMinus?: boolean }) => (
  <View className="flex-row items-center justify-between">
    <Text className="text-sm font-medium text-gray-500">{label}</Text>
    <Text className={`text-sm font-bold ${isMinus ? "text-red-500" : "text-gray-900"}`}>{value}</Text>
  </View>
);

const styles = StyleSheet.create({ box: { boxShadow: "0 4px 25px rgba(0,0,0,0.03)" } });
