import React, { memo } from "react";
import { StyleSheet, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import type { OrderResponse } from "@repo/types";
import { formatVnd } from "@repo/lib";
import { lift } from "@repo/app-ui";
import { Clock, ImageWithFallback, MapPin, Pressable, Store } from "@repo/ui";
import { useOpenRestaurant } from "@/features/search/components/layouts/useOpenRestaurant";
import { getOrderStatusStyle } from "../constants";

interface OrderHistoryPosterProps {
  order: OrderResponse;
  onPress: (order: OrderResponse) => void;
}

export const POSTER_RATIO = 7 / 8;
const CAPTION = "text-[10px] font-bold uppercase leading-[12px] tracking-widest text-white/40";

/** A past order on a tablet: the photo of the restaurant with everything written over it (web card from `md` on). */
const OrderHistoryPoster = memo(function OrderHistoryPoster({ order, onPress }: OrderHistoryPosterProps) {
  const { icon: StatusIcon, ...status } = getOrderStatusStyle(order.orderStatus);
  const { restaurant } = order;
  const openRestaurant = useOpenRestaurant(restaurant.slug || String(restaurant.id));
  const items = `${order.orderItems.reduce((sum, { quantity }) => sum + quantity, 0)} items`;
  const orderDate = order.createdAt ? new Date(order.createdAt) : new Date();

  return (
    <Pressable
      onPress={() => onPress(order)}
      accessibilityRole="button"
      accessibilityLabel={`Order at ${restaurant.name}, ${formatVnd(order.totalAmount)}, ${status.label}`}
      className="w-full rounded-[40px] bg-[#0A0A0A] active:scale-[0.98]"
      style={styles.card}
    >
      <View className="absolute inset-0 overflow-hidden rounded-[40px]">
        <ImageWithFallback
          src={restaurant.imageUrl || ""}
          placeholderMode="horizontal"
          containerClassName="h-full w-full"
          className="h-full w-full"
          contentFit="cover"
        />
        <LinearGradient
          colors={["rgba(0,0,0,0.2)", "rgba(10,10,10,0.2)", "rgba(10,10,10,0.4)", "#0A0A0A"]}
          locations={[0, 0.25, 0.5, 1]}
          style={StyleSheet.absoluteFill}
        />
      </View>

      <View className="flex-1 justify-between p-6">
        <View className="flex-row items-start justify-between">
          <View
            className={`flex-row items-center gap-1.5 rounded-[18px] border bg-white py-1.5 pl-1.5 pr-3 ${status.border}`}
          >
            <View className={`h-6 w-6 items-center justify-center rounded-[12px] ${status.iconBg}`}>
              <StatusIcon size={14} color={status.iconColor} strokeWidth={3} />
            </View>
            <Text className={`font-anton text-[15px] font-black uppercase leading-[22px] ${status.color}`}>
              {status.label}
            </Text>
          </View>
          <View className="rounded-2xl border border-white/10 bg-black/40 px-3 py-2.5">
            <Text className="font-anton text-xs font-bold uppercase text-white/95">{items}</Text>
          </View>
        </View>

        <View>
          <View className="flex-row items-baseline gap-1.5">
            <Text className="font-anton text-lg font-semibold tracking-wide text-white/60">Total:</Text>
            <Text className="font-anton text-3xl font-semibold leading-[45px] text-white" style={styles.ink}>
              {formatVnd(order.totalAmount)}
            </Text>
          </View>
          <Text numberOfLines={1} className="mt-1 text-base font-bold leading-[20px] text-white/90" style={styles.ink}>
            {restaurant.name}
          </Text>
          <View className="mt-2 flex-row items-start gap-1">
            <MapPin size={12} color="rgba(255,255,255,0.5)" style={styles.pin} />
            <Text numberOfLines={2} className="flex-1 text-xs font-medium text-white/50">
              {order.deliveryAddress}
            </Text>
          </View>

          <View className="mt-5 flex-row items-center gap-8">
            <View className="gap-2">
              <Text className="font-anton text-xl leading-[28px] text-white">{items}</Text>
              <Text className={CAPTION}>Quantity</Text>
            </View>
            <View className="h-10 w-px bg-white/15" />
            <View className="min-w-0 flex-1 gap-1">
              <Text
                numberOfLines={2}
                className="text-sm font-medium italic leading-[17.5px] tracking-tight text-white/90"
              >
                {order.orderItems.map(({ dish }) => dish.name).join(", ")}
              </Text>
              <Text className={CAPTION}>Items overview</Text>
            </View>
          </View>

          <LinearGradient
            colors={["rgba(255,255,255,0.2)", "rgba(255,255,255,0.1)", "rgba(255,255,255,0)"]}
            start={LEFT}
            end={RIGHT}
            style={styles.rule}
          />

          <View className="flex-row items-center justify-between gap-3">
            <Pressable
              onPress={openRestaurant}
              accessibilityRole="button"
              accessibilityLabel={`Open ${restaurant.name}`}
              className="min-w-0 flex-shrink flex-row items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2 active:scale-[0.98] active:bg-white/10"
            >
              <Store size={14} color="rgba(255,255,255,0.6)" />
              <Text numberOfLines={1} className="flex-shrink text-xs font-bold uppercase tracking-wider text-white/70">
                {restaurant.name}
              </Text>
            </Pressable>
            <View className="flex-row items-center gap-1.5">
              <Clock size={14} color="rgba(255,255,255,0.4)" />
              <Text className="text-xs font-medium text-white/40">
                {orderDate.toLocaleDateString("vi-VN", { day: "numeric", month: "short" })}
              </Text>
            </View>
          </View>
        </View>
      </View>
    </Pressable>
  );
});

const LEFT = { x: 0, y: 0 };
const RIGHT = { x: 1, y: 0 };

const styles = StyleSheet.create({
  card: { aspectRatio: POSTER_RATIO, ...lift(8, "0 0 25px rgba(0,0,0,0.1)") },
  ink: { textShadowColor: "rgba(0,0,0,0.5)", textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 8 },
  pin: { marginTop: 2 },
  rule: { height: 1, marginTop: 20, marginBottom: 16 },
});

export default OrderHistoryPoster;
