import React from "react";
import { Text, View } from "react-native";
import { formatVnd } from "@repo/lib";
import type { Restaurant } from "@repo/types";
import { ChevronRight, MapPin, Navigation, Star, Pressable } from "@repo/ui";
import { TextShimmer } from "@/components/shimmer";

/** Title, description and address block (web `RestaurantHeader`). */
export function RestaurantHeader({ restaurant, children }: { restaurant: Restaurant; children?: React.ReactNode }) {
  return (
    <View className="flex-1 min-w-0 gap-2">
      <Text className="text-[24px] font-bold text-[#1A1A1A] font-anton" style={{ lineHeight: 27, letterSpacing: -0.2 }}>
        {restaurant.name.toUpperCase()}
      </Text>
      {restaurant.description ? (
        <Text numberOfLines={2} className="text-[14px] leading-[21px] text-[#525252]">
          {restaurant.description}
        </Text>
      ) : null}
      {restaurant.address ? (
        <View className="flex-row items-start gap-2">
          <View className="w-[22px] h-[22px] rounded-full bg-[#1A1A1A]/[0.06] items-center justify-center">
            <MapPin size={12} color="#1A1A1A" strokeWidth={2.25} />
          </View>
          <Text numberOfLines={2} className="flex-1 pt-[2px] text-[13px] leading-[18px] font-medium text-[#1A1A1A]">
            {restaurant.address}
          </Text>
        </View>
      ) : null}
      {children}
    </View>
  );
}

/** Lime rating pill that opens the reviews sheet. */
export function RestaurantRating({ rating, onPress }: { rating?: string | number; onPress?: () => void }) {
  if (!rating) return null;
  const formatted = Number(rating).toFixed(1).replace(".", ",");
  return (
    <Pressable
      onPress={onPress}
      className="flex-row items-center bg-primary border border-lime-200 rounded-[15px] p-1 gap-2 active:scale-95"
    >
      <View className="w-6 h-6 rounded-[10px] bg-[#1A1A1A] items-center justify-center">
        <Star size={12} color="#FACC15" fill="#FACC15" />
      </View>
      <View className="flex-row items-center gap-1">
        <Text className="text-[15px] font-anton font-bold text-[#1A1A1A]">{formatted}</Text>
        <ChevronRight size={12} color="#D1D5DB" />
      </View>
    </Pressable>
  );
}

interface RestaurantShippingProps {
  isLoading: boolean;
  distance: number;
  baseFee: number;
  finalFee: number;
  hasFreeship: boolean;
  isOverDistance?: boolean;
}

/** Distance + delivery fee (strike-through when a freeship voucher applies). */
export function RestaurantShipping({
  isLoading,
  distance,
  baseFee,
  finalFee,
  hasFreeship,
  isOverDistance = false,
}: RestaurantShippingProps) {
  if (!isLoading && distance <= 0) return null;

  return (
    <View className="flex-row items-center gap-1.5 ml-1 pt-0.5">
      <Navigation size={12} color="#1A1A1A" />
      <View className="flex-row items-baseline gap-1.5">
        {isLoading ? (
          <TextShimmer width={70} height={16} />
        ) : isOverDistance ? (
          <Text className="text-[13px] font-anton font-bold text-gray-400 uppercase tracking-tight">Out of range</Text>
        ) : hasFreeship && finalFee < baseFee ? (
          <>
            <Text className="text-[14px] font-anton font-semibold text-[#1A1A1A]">{formatVnd(finalFee)}</Text>
            <Text className="text-[10px] text-gray-400 line-through font-bold">{formatVnd(baseFee)}</Text>
          </>
        ) : (
          <>
            <Text className="text-[14px] font-anton font-semibold text-[#1A1A1A]">{formatVnd(baseFee)}</Text>
            <Text className="text-[10px] font-bold text-gray-400">({distance.toFixed(1)} km)</Text>
          </>
        )}
      </View>
    </View>
  );
}
