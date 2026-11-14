import React, { memo } from "react";
import { Animated, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import type { Voucher } from "@repo/types";
import { formatVnd } from "@repo/lib";
import { Scrim } from "@/components/ui/Scrim";
import { Check, ChevronRight, Pressable, Star, Store, Tag, Truck } from "@repo/ui";
import { LoopView } from "@/components/ui/LoopView";

interface PromoVoucherCardProps {
  voucher: Voucher;
  selected: boolean;
  /** 0 → 1 while it is chosen, from `useVoucherChoice`. */
  chosen: Animated.Value;
  onSelect: (id: number) => void;
  disabled?: boolean;
  reason?: string;
  isBest?: boolean;
  currentOrderValue?: number;
  restaurantSlug?: string | null;
  /** Called before navigating to the restaurant from the "buy more" panel. */
  onNavigateAway?: () => void;
}

/** Light band sweeping over the "best match" ribbon. */
function Shine() {
  return (
    <LoopView
      from={{ translateX: -110 }}
      to={{ translateX: 110 }}
      duration={2000}
      style={[StyleSheet.absoluteFill, { opacity: 0.4 }]}
    >
      <Scrim to="r" from="rgba(255,255,255,0)" via="rgba(255,255,255,0.8)" end="rgba(255,255,255,0)" />
    </LoopView>
  );
}

/** Selectable voucher ticket with "best match" ribbon and an "add X to unlock" panel when ineligible. */
export default memo(function PromoVoucherCard({
  voucher,
  selected,
  chosen,
  onSelect,
  disabled = false,
  reason,
  isBest = false,
  currentOrderValue,
  restaurantSlug,
  onNavigateAway,
}: PromoVoucherCardProps) {
  const router = useRouter();
  const isFreeship = voucher.discountType === "FREESHIP";

  const benefitText = isFreeship
    ? `off ${formatVnd(voucher.maxDiscountAmount || 0)} delivery fee`
    : voucher.discountType === "PERCENTAGE"
      ? `${voucher.discountValue}% off food`
      : `${formatVnd(voucher.discountValue)} off food`;

  const missingAmount =
    typeof currentOrderValue === "number" && typeof voucher.minOrderValue === "number"
      ? Math.max(0, voucher.minOrderValue - currentOrderValue)
      : null;

  const title = voucher.description
    ? voucher.description.toUpperCase()
    : voucher.code
      ? `CODE: ${voucher.code}`
      : isFreeship
        ? "DELIVERY DISCOUNT"
        : "ORDER DISCOUNT";

  const primaryValue =
    isFreeship && voucher.maxDiscountAmount
      ? formatVnd(voucher.maxDiscountAmount)
      : isFreeship
        ? "FREE SHIP"
        : voucher.discountType === "PERCENTAGE"
          ? `${voucher.discountValue}%`
          : formatVnd(voucher.discountValue);

  const subValue = isFreeship
    ? voucher.maxDiscountAmount
      ? "OFF SHIPPING"
      : null
    : voucher.discountType === "PERCENTAGE" && voucher.maxDiscountAmount
      ? `OFF FOOD, Up to ${formatVnd(voucher.maxDiscountAmount)}`
      : "OFF FOOD";

  const minOrderText =
    typeof voucher.minOrderValue === "number" && voucher.minOrderValue > 0
      ? `Min. Order ${formatVnd(voucher.minOrderValue)}`
      : "No Min. Order";

  const Icon = isFreeship ? Truck : Tag;
  const grow = chosen.interpolate({ inputRange: [0, 1], outputRange: [0.9, 1] });
  const accent = isFreeship ? "text-blue-600" : "text-primary";
  const showReasonPanel = disabled && !!reason;

  return (
    <View className="w-full mb-3 relative">
      {isBest && !disabled && (
        <View
          className="absolute -top-3 left-6 z-20 flex-row items-center gap-1.5 h-[22px] px-3 rounded-full overflow-hidden"
          style={{ boxShadow: "0 4px 6px -1px rgba(0,0,0,0.1), 0 2px 4px -2px rgba(0,0,0,0.1)" }}
        >
          <Scrim to="br" from="#FFD700" end="#FFA500" />
          <Shine />
          <Star size={11} color="#fff" fill="#fff" />
          <Text className="text-[10px] font-bold text-white uppercase tracking-tight">Best Match</Text>
        </View>
      )}

      <View className={showReasonPanel ? "rounded-[28px] bg-gray-100" : ""}>
        <Pressable
          sound={disabled ? undefined : "tap"}
          onPress={() => !disabled && onSelect(voucher.id)}
          className={`relative p-3.5 pr-12 rounded-[28px] border-[3px] flex-row items-stretch gap-4 z-10 ${
            disabled ? "bg-gray-50 border-gray-100" : "bg-white border-gray-100"
          }`}
          style={{ boxShadow: "0 0 15px rgba(0,0,0,0.06)" }}
        >
          <Animated.View pointerEvents="none" style={[styles.chosen, { opacity: chosen }]}>
            <View
              className={`flex-1 rounded-[28px] border-[3px] ${
                isFreeship ? "bg-blue-50 border-blue-400" : "bg-lime-50 border-primary"
              }`}
            />
          </Animated.View>

          {typeof voucher.remainingUsage === "number" && (
            <View className="absolute -top-2 -right-1 z-10 bg-black px-2.5 py-0.5 rounded-xl border-2 border-black" style={{ opacity: disabled ? 0.5 : 1 }}>
              <Text className="text-white font-anton font-bold text-[12px]">x{voucher.remainingUsage}</Text>
            </View>
          )}

          <View className="flex-1 justify-center min-w-0">
            <View className="flex-row items-center gap-2.5 mb-1">
              <View className="w-8 h-8 rounded-xl items-center justify-center bg-gray-100">
                <Icon size={16} color="#9CA3AF" strokeWidth={3} />
                <Animated.View style={[StyleSheet.absoluteFill, { opacity: chosen }]}>
                  <View
                    className={`flex-1 rounded-xl items-center justify-center ${isFreeship ? "bg-blue-200" : "bg-lime-200"}`}
                  >
                    <Icon size={16} color={isFreeship ? "#1D4ED8" : "#3F6212"} strokeWidth={3} />
                  </View>
                </Animated.View>
              </View>
              <Text className="flex-1 text-[10px] leading-[15px] font-extrabold uppercase tracking-wider text-gray-400" style={{ opacity: disabled ? 0.6 : 1 }}>
                {title}
              </Text>
            </View>

            <View className="flex-row items-baseline gap-2">
              <Text className={`font-anton font-bold text-2xl leading-6 tracking-tight ${accent}`} style={{ opacity: disabled ? 0.4 : 1 }}>
                {primaryValue}
              </Text>
              {subValue ? (
                <Text className={`text-[13px] font-extrabold ${isFreeship ? "text-blue-300" : "text-primary"}`} style={{ opacity: disabled ? 0.3 : 0.7 }}>
                  {subValue}
                </Text>
              ) : null}
            </View>

            <View className="mt-1.5 flex-row flex-wrap items-center gap-x-2.5 gap-y-0.5">
              <Text className={`text-[11px] font-bold ${selected ? "text-gray-600" : "text-gray-400"}`}>{minOrderText}</Text>
              <View className="w-1 h-1 rounded-full bg-gray-200" />
              <Text className={`text-[11px] font-bold ${selected ? "text-gray-600" : "text-gray-400 opacity-60"}`}>
                {voucher.endDate ? `Valid until ${new Date(voucher.endDate).toLocaleDateString("en-GB")}` : "No Expiry"}
              </Text>
            </View>
          </View>

          {!disabled && (
            <View className="absolute top-1/2 right-4 -mt-3.5" pointerEvents="none">
              <Animated.View style={{ transform: [{ scale: grow }] }}>
                <View className="w-7 h-7 rounded-full bg-gray-100" />
                <Animated.View style={[StyleSheet.absoluteFill, { opacity: chosen }]}>
                  <View
                    className={`flex-1 rounded-full items-center justify-center ${isFreeship ? "bg-blue-500" : "bg-lime-500"}`}
                  >
                    <Check size={16} color="#fff" strokeWidth={6} />
                  </View>
                </Animated.View>
              </Animated.View>
            </View>
          )}
        </Pressable>

        {showReasonPanel && (
          <Pressable
            onPress={() => {
              if (!restaurantSlug) return;
              onNavigateAway?.();
              router.push(`/restaurants/${restaurantSlug}`);
            }}
            className="px-3.5 py-2.5 flex-row items-center justify-between"
          >
            <View className="flex-row items-center gap-2 flex-1 min-w-0">
              <View className="w-7 h-7 rounded-full bg-white items-center justify-center">
                <Store size={12} color="#9CA3AF" />
              </View>
              {missingAmount !== null && missingAmount > 0 ? (
                <Text className="flex-1 text-[10px] font-bold text-gray-500 uppercase tracking-tight">
                  Add <Text className="font-anton text-[13px] text-black">{formatVnd(missingAmount)}</Text> get {benefitText}
                </Text>
              ) : (
                <Text className="text-[9px] font-black text-gray-400 uppercase tracking-widest">{reason}</Text>
              )}
            </View>
            <View className="w-6 h-6 rounded-full bg-white items-center justify-center">
              <ChevronRight size={16} color="#D1D5DB" strokeWidth={3} />
            </View>
          </Pressable>
        )}
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  // Over the border of the card, not inside it
  chosen: { position: "absolute", top: -3, left: -3, right: -3, bottom: -3 },
});
