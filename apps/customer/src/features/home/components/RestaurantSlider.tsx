import React from "react";
import { Pressable, Text, View, useWindowDimensions } from "react-native";
import { useRouter } from "expo-router";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import { runOnJS } from "react-native-reanimated";
import type { Restaurant } from "@repo/types";
import {
  AnimatePresence,
  ChevronLeft,
  ChevronRight,
  ImageWithFallback,
  Loader2,
  MapPin,
  MotiView,
  Store,
} from "@repo/ui";
import { useDeliveryLocationStore } from "@/store/deliveryLocationStore";
import { useUIStore } from "@/store/uiStore";

interface RestaurantSliderProps {
  restaurants: Restaurant[];
  activeIndex: number;
  onRestaurantChange: (index: number) => void;
  onNext?: () => void;
  onPrevious?: () => void;
  isFetchingNextPage?: boolean;
  hasNextPage?: boolean;
}

function formatShortAddress(address?: string | null) {
  if (!address) return "selected address";
  return address
    .split(",")
    .map((s) => s.trim())
    // Filter out parts that are purely numbers (postal codes)
    .filter((s) => !/^\d+$/.test(s))
    // Clean leading house numbers from the first part
    .map((s, idx) => (idx === 0 ? s.replace(/^\d+[\d\-/]*\s+/, "") : s))
    .slice(0, 3)
    .join(", ");
}

export default function RestaurantSlider({
  restaurants,
  activeIndex,
  onRestaurantChange,
  onNext,
  onPrevious,
  isFetchingNextPage = false,
}: RestaurantSliderProps) {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const selectedLocation = useDeliveryLocationStore((s) => s.selectedLocation);
  const setLocationPickerOpen = useUIStore((s) => s.setLocationPickerOpen);

  const openRestaurant = (restaurant: Restaurant) => {
    if (restaurant.slug) router.push(`/restaurants/${restaurant.slug}`);
  };

  const handlePrevious = () => {
    if (onPrevious) return onPrevious();
    onRestaurantChange(activeIndex === 0 ? restaurants.length - 1 : activeIndex - 1);
  };
  const handleNext = () => {
    if (onNext) return onNext();
    onRestaurantChange(activeIndex === restaurants.length - 1 ? 0 : activeIndex + 1);
  };

  const pan = Gesture.Pan()
    .activeOffsetX([-16, 16])
    .failOffsetY([-16, 16])
    .onEnd((e) => {
      const total = e.translationX + e.velocityX * 0.08;
      if (Math.abs(total) > 40) {
        if (total > 0) runOnJS(handlePrevious)();
        else runOnJS(handleNext)();
      }
    });

  if (!restaurants || restaurants.length === 0) {
    return (
      <View className="w-full items-center justify-center py-12 px-6">
        <MotiView from={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} className="items-center">
          <View className="relative mb-6">
            <View className="w-16 h-16 rounded-[24px] bg-white/20 items-center justify-center border border-white/5">
              <Store size={32} color="rgba(255,255,255,0.3)" strokeWidth={1.2} />
            </View>
            <View className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-white/10 items-center justify-center border-2 border-[#1A1A1A]">
              <MapPin size={16} color="rgba(255,255,255,0.4)" strokeWidth={2.5} />
            </View>
          </View>

          <View className="max-w-md gap-2 mb-8 items-center">
            {isFetchingNextPage ? (
              <View className="items-center gap-3">
                <Loader2 size={24} color="rgba(255,255,255,0.2)" />
                <Text className="text-lg font-bold text-white tracking-tight">Searching...</Text>
              </View>
            ) : (
              <>
                <Text className="text-base font-bold text-white tracking-tight">No restaurants found</Text>
                <Text className="text-[13px] text-gray-400 font-medium leading-5 text-center max-w-[280px]">
                  Sorry, no restaurants in this category at{" "}
                  <Text className="text-white font-semibold">{formatShortAddress(selectedLocation?.address)}</Text>
                </Text>
              </>
            )}
          </View>

          {!isFetchingNextPage && (
            <Pressable
              onPress={() => setLocationPickerOpen(true)}
              className="flex-row items-center gap-2.5 px-6 py-3 bg-primary/60 border-2 border-white/20 rounded-full active:scale-95"
            >
              <MapPin size={16} color="rgba(255,255,255,0.9)" strokeWidth={2.5} />
              <Text className="text-white/90 font-anton text-lg uppercase">Change delivery location</Text>
              <ChevronRight size={16} color="rgba(255,255,255,0.4)" strokeWidth={3} />
            </Pressable>
          )}
        </MotiView>
      </View>
    );
  }

  const restaurant = restaurants[Math.min(activeIndex, restaurants.length - 1)];
  const cardWidth = width * 0.65;
  const imageHeight = Math.round(cardWidth / 1.35);

  return (
    <View className="relative w-full px-4" style={{ minHeight: 400 }}>
      <GestureDetector gesture={pan}>
        <View className="w-full items-center" style={{ minHeight: 400 }}>
          <AnimatePresence exitBeforeEnter>
            <MotiView
              key={`${restaurant.id}-${activeIndex}`}
              from={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              transition={{ type: "timing", duration: 350 }}
              style={{ width: cardWidth }}
            >
              <Pressable onPress={() => openRestaurant(restaurant)} className="active:scale-[0.98]">
                <View
                  className="w-full rounded-[28px] overflow-hidden"
                  style={{ height: imageHeight, shadowColor: "#000", shadowOpacity: 0.12, shadowRadius: 30 }}
                >
                  <ImageWithFallback
                    src={restaurant.imageUrl ?? "https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=800"}
                    placeholderMode="horizontal"
                    className="w-full h-full"
                    contentFit="cover"
                  />
                </View>
                <View className="mt-5 w-full">
                  <Text
                    numberOfLines={2}
                    className="font-anton text-[24px] text-white uppercase mb-3"
                    style={{ letterSpacing: -0.3, lineHeight: 26 }}
                  >
                    {restaurant.name}
                  </Text>
                  <Text numberOfLines={3} className="text-[12px] text-gray-300 leading-[18px] mb-4">
                    {restaurant.description}
                  </Text>
                  <Pressable onPress={() => openRestaurant(restaurant)} className="flex-row items-center pl-1 gap-2.5">
                    <Text className="text-[13px] font-bold text-white uppercase">EXPLORE</Text>
                    <ChevronRight size={16} color="#fff" />
                  </Pressable>
                </View>
              </Pressable>
            </MotiView>
          </AnimatePresence>
        </View>
      </GestureDetector>

      <Pressable
        onPress={handlePrevious}
        className="absolute left-0 w-10 h-10 rounded-full bg-white/10 border-2 border-white/30 items-center justify-center z-30 active:scale-95"
        style={{ top: imageHeight / 2 - 20 }}
      >
        <ChevronLeft size={20} color="#fff" />
      </Pressable>
      <Pressable
        onPress={handleNext}
        className="absolute right-0 w-10 h-10 rounded-full bg-white/10 border-2 border-white/30 items-center justify-center z-30 active:scale-95"
        style={{ top: imageHeight / 2 - 20 }}
      >
        <ChevronRight size={20} color="#fff" />
      </Pressable>
    </View>
  );
}
