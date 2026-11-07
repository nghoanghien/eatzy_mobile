import React from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import type { Restaurant } from "@repo/types";
import { Heart, ImageWithFallback, MapPin, MotiView, Star, Store } from "@repo/ui";
import { sileo } from "@/components/DynamicIslandToast";
import { Scrim } from "@/components/ui/Scrim";

interface FavoriteRestaurantCardProps {
  restaurant: Restaurant;
  onPress: () => void;
  onRemove?: () => void;
  isLoading?: boolean;
}

/** Portrait favourite tile: rating chip, heart toggle, name/address and a "Closed" ribbon. */
export default function FavoriteRestaurantCard({ restaurant, onPress, onRemove, isLoading }: FavoriteRestaurantCardProps) {
  const isClosed = !!restaurant.status && restaurant.status !== "OPEN";

  const handlePress = () => {
    if (isClosed) {
      sileo.error({ actionType: "store_closed", description: restaurant.name });
      return;
    }
    onPress();
  };

  return (
    <Pressable onPress={handlePress} className="relative w-full pt-1 active:scale-[0.98]" style={{ aspectRatio: 4 / 5 }}>
      <View
        className="absolute inset-0 overflow-hidden rounded-[32px]"
        style={{ boxShadow: "0 3px 15px rgba(0,0,0,0.08)" }}
      >
        <ImageWithFallback
          src={restaurant.imageUrl || ""}
          placeholderMode="vertical"
          className="w-full h-full"
          contentFit="cover"
          style={isClosed ? { opacity: 0.75 } : undefined}
        />
        {isClosed && <View className="absolute inset-0 bg-primary/20" />}
        <Scrim to="t" from="rgba(10,10,10,1)" via="rgba(10,10,10,0.4)" end="rgba(10,10,10,0)" />
        <Scrim to="b" from="rgba(0,0,0,0.2)" end="rgba(0,0,0,0)" style={{ bottom: undefined, height: 96 }} />
      </View>

      <View className="flex-1 p-3 justify-between">
        <View className="flex-row justify-between items-start">
          {restaurant.rating ? (
            <MotiView
              from={{ translateX: -20, opacity: 0 }}
              animate={{ translateX: 0, opacity: 1 }}
              className="flex-row items-center gap-1 bg-white/95 pl-1 pr-2 py-1 rounded-[16px] border border-white/20"
            >
              <View className="w-4 h-4 rounded-md bg-amber-100 items-center justify-center">
                <Star size={10} color="#D97706" fill="#D97706" strokeWidth={3} />
              </View>
              <Text className="text-[11px] font-black font-anton uppercase text-amber-700">{Number(restaurant.rating).toFixed(1)}</Text>
            </MotiView>
          ) : (
            <View />
          )}

          <Pressable
            onPress={onRemove}
            disabled={isLoading}
            className="w-8 h-8 rounded-2xl bg-black/40 border border-white/10 items-center justify-center active:bg-red-500"
          >
            {isLoading ? <ActivityIndicator size="small" color="#fff" /> : <Heart size={16} color="#EF4444" fill="#EF4444" />}
          </Pressable>
        </View>

        <View className="gap-2">
          <View className="gap-0.5">
            <Text numberOfLines={1} className="text-lg font-anton font-semibold text-white uppercase" style={{ lineHeight: 26 }}>
              {restaurant.name}
            </Text>
            {restaurant.address ? (
              <View className="flex-row items-center gap-1">
                <MapPin size={10} color="rgba(255,255,255,0.5)" />
                <Text numberOfLines={1} className="flex-1 text-[10px] text-white/50 font-medium">{restaurant.address}</Text>
              </View>
            ) : null}
          </View>

          <View className="h-px bg-white/15 w-full" />

          <View className="flex-row items-center gap-1.5 pt-0.5">
            <View className={`w-5 h-5 rounded-md items-center justify-center ${isClosed ? "bg-white/5" : "bg-white/10"}`}>
              <Store size={12} color={isClosed ? "rgba(255,255,255,0.5)" : "#fff"} />
            </View>
            <Text
              className={`text-[10px] font-bold border-b ${
                isClosed ? "text-white/40 border-white/10" : "text-white/70 border-white/30"
              }`}
            >
              {isClosed ? "Store Closed" : "Visit Restaurant"}
            </Text>
          </View>
        </View>
      </View>

      {isClosed && (
        <MotiView
          from={{ translateX: 20, opacity: 0 }}
          animate={{ translateX: 0, opacity: 1 }}
          transition={{ type: "spring", delay: 100, damping: 20 }}
          className="absolute -right-2 top-16 z-20 flex-row items-center gap-2 bg-red-600 pl-4 pr-5 py-2 rounded-l-2xl border-y border-l border-white/30"
        >
          <Store size={14} color="#fff" strokeWidth={3} />
          <Text className="text-[11px] font-black font-anton uppercase tracking-[1.5px] text-white">Closed</Text>
        </MotiView>
      )}
    </Pressable>
  );
}
