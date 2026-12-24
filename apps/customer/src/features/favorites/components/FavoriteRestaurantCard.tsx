import React, { memo } from "react";
import { ActivityIndicator, Text, View } from "react-native";
import type { Restaurant } from "@repo/types";
import { DottedText, Heart, ImageWithFallback, MapPin, MotiView, Star, Store, Pressable } from "@repo/ui";
import { sileo, Scrim, useIsTablet, usePageWidth } from "@repo/app-ui";
import { ClosedRibbon } from "@/components/ui/ClosedRibbon";
import { CLOSED_TILE_PHOTO, COLOR_BLEND } from "@/shared/closedPhoto";

interface FavoriteRestaurantCardProps {
  restaurant: Restaurant;
  onPress: (restaurant: Restaurant) => void;
  onRemove: (restaurant: Restaurant) => void;
  isLoading?: boolean;
}

/** Portrait favourite tile: rating chip, heart toggle, name/address and a "Closed" ribbon. */
export default memo(function FavoriteRestaurantCard({
  restaurant,
  onPress,
  onRemove,
  isLoading,
}: FavoriteRestaurantCardProps) {
  const isTablet = useIsTablet();
  /** Held upright, the card is too low for the big label above the name. */
  const isBroad = usePageWidth() >= 1000;
  const isClosed = !!restaurant.status && restaurant.status !== "OPEN";

  const handlePress = () => {
    if (isClosed) {
      sileo.error({ actionType: "store_closed", description: restaurant.name });
      return;
    }
    onPress(restaurant);
  };

  return (
    <Pressable
      onPress={handlePress}
      className="relative w-full pt-1 active:scale-[0.98]"
      style={{ aspectRatio: isTablet ? 7 / 8 : 4 / 5 }}
    >
      <View
        className={`absolute inset-0 ${isTablet ? "rounded-[40px]" : "rounded-[32px]"}`}
        style={{ boxShadow: isTablet ? "0 0 25px rgba(0,0,0,0.1)" : "0 3px 15px rgba(0,0,0,0.08)" }}
      />
      {/* One picture while the list scrolls, instead of the photo, its shades and its round corners each time */}
      <View
        renderToHardwareTextureAndroid
        className={`absolute inset-0 overflow-hidden ${isTablet ? "rounded-[40px]" : "rounded-[32px]"}`}
      >
        <ImageWithFallback
          src={restaurant.imageUrl || ""}
          placeholderMode="vertical"
          className="w-full h-full"
          contentFit="cover"
          style={isClosed ? CLOSED_TILE_PHOTO : undefined}
        />
        {isClosed && <View className="absolute inset-0 bg-primary/20" style={COLOR_BLEND} />}
        <Scrim to="t" from="rgba(10,10,10,1)" via="rgba(10,10,10,0.4)" end="rgba(10,10,10,0)" />
        <Scrim to="b" from="rgba(0,0,0,0.2)" end="rgba(0,0,0,0)" style={{ bottom: undefined, height: 96 }} />
      </View>

      <View renderToHardwareTextureAndroid className={`flex-1 justify-between ${isTablet ? "p-4" : "p-3"}`}>
        <View className="flex-row justify-between items-start">
          {restaurant.rating ? (
            <MotiView
              from={{ translateX: -20, opacity: 0 }}
              animate={{ translateX: 0, opacity: 1 }}
              className={`flex-row items-center bg-white/95 border border-white/20 ${
                isTablet ? "gap-1.5 rounded-[18px] py-1.5 pl-1.5 pr-3" : "gap-1 pl-1 pr-2 py-1 rounded-[16px]"
              }`}
            >
              <View
                className={`bg-amber-100 items-center justify-center ${isTablet ? "h-6 w-6 rounded-[12px]" : "w-4 h-4 rounded-md"}`}
              >
                <Star size={isTablet ? 14 : 10} color="#D97706" fill="#D97706" strokeWidth={3} />
              </View>
              <Text
                className={`font-black font-anton uppercase text-amber-700 ${isTablet ? "text-[15px] leading-[22px]" : "text-[11px]"}`}
              >
                {Number(restaurant.rating).toFixed(1)}
              </Text>
            </MotiView>
          ) : (
            <View />
          )}

          <Pressable
            onPress={() => onRemove(restaurant)}
            disabled={isLoading}
            accessibilityLabel="Remove from favorites"
            className={`rounded-2xl bg-black/40 border border-white/10 items-center justify-center active:bg-red-500 ${isTablet ? "h-10 w-10" : "w-8 h-8"}`}
          >
            {isLoading ? (
              <ActivityIndicator size="small" color="#fff" />
            ) : (
              <Heart size={isTablet ? 20 : 16} color="#EF4444" fill="#EF4444" />
            )}
          </Pressable>
        </View>

        <View className={isTablet ? "gap-3.5" : "gap-2"}>
          <View className={isTablet ? "gap-1" : "gap-0.5"}>
            <Text
              numberOfLines={1}
              className={`font-anton font-semibold text-white uppercase ${isTablet ? "text-2xl" : "text-lg"}`}
              style={{ lineHeight: isTablet ? 34 : 26 }}
            >
              {restaurant.name}
            </Text>
            {restaurant.address ? (
              <View className="flex-row items-center gap-1">
                <MapPin size={isTablet ? 12 : 10} color="rgba(255,255,255,0.5)" />
                <Text
                  numberOfLines={1}
                  className={`flex-1 text-white/50 font-medium ${isTablet ? "text-xs" : "text-[10px]"}`}
                >
                  {restaurant.address}
                </Text>
              </View>
            ) : null}
          </View>

          {isTablet ? (
            <View className={`flex-row items-center pt-1 ${isBroad ? "gap-5" : "gap-3"}`}>
              <Fact label="Category" value={restaurant.categories?.[0]?.name || "N/A"} />
              <View className="h-8 w-px bg-white/10" />
              <Fact isWhole label="Status" value={isClosed ? "CLOSED" : "OPEN"} isRed={isClosed} />
            </View>
          ) : null}

          <View className="h-px w-full">
            <Scrim to="r" from="rgba(255,255,255,0.2)" via="rgba(255,255,255,0.1)" end="rgba(255,255,255,0)" />
          </View>

          <View className={`flex-row items-center ${isTablet ? "gap-2 pt-1" : "gap-1.5 pt-0.5"}`}>
            <View
              className={`${isTablet ? "h-6 w-6 rounded-lg" : "w-5 h-5 rounded-md"} items-center justify-center ${isClosed ? "bg-white/5" : "bg-white/10"}`}
            >
              <Store size={isTablet ? 14 : 12} color={isClosed ? "rgba(255,255,255,0.5)" : "#fff"} />
            </View>
            {isClosed ? (
              <Text className={`font-bold text-white/40 ${isTablet ? "text-sm" : "text-[10px]"}`}>Store Closed</Text>
            ) : (
              <DottedText
                className={`font-bold text-white/70 ${isTablet ? "text-sm" : "text-[10px]"}`}
                dotsClassName="border-white/50"
              >
                Visit Restaurant
              </DottedText>
            )}
          </View>
        </View>
      </View>

      {isClosed && <ClosedRibbon side="right" top={isBroad ? 80 : 64} isLarge={isBroad} />}
    </Pressable>
  );
});

interface FactProps {
  label: string;
  value: string;
  isRed?: boolean;
  /** Never cut off. */
  isWhole?: boolean;
}

function Fact({ label, value, isRed = false, isWhole = false }: FactProps) {
  return (
    <View className={isWhole ? "flex-shrink-0" : "flex-shrink"}>
      <Text numberOfLines={1} className={`font-anton text-lg leading-[26px] ${isRed ? "text-red-400" : "text-white"}`}>
        {value}
      </Text>
      <Text className="text-[10px] font-bold uppercase leading-[13px] tracking-widest text-white/40">{label}</Text>
    </View>
  );
}
