import React, { useRef } from "react";
import { Text, View, useWindowDimensions } from "react-native";
import { useRouter } from "expo-router";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, { runOnJS, useAnimatedStyle, useSharedValue, withSpring } from "react-native-reanimated";
import type { Restaurant } from "@repo/types";
import {
  AnimatePresence,
  ChevronLeft,
  ChevronRight,
  ImageWithFallback,
  LoadingSpinner,
  MapPin,
  MotiView,
  Store,
  Pressable,
} from "@repo/ui";
import { PrefetchRestaurant } from "@/features/restaurant/components/PrefetchRestaurant";
import { useDeliveryLocationStore } from "@/store/deliveryLocationStore";
import { useUIStore } from "@/store/uiStore";
import { useIsTablet, webTiming } from "@repo/app-ui";

interface RestaurantSliderProps {
  restaurants: Restaurant[];
  activeIndex: number;
  onRestaurantChange: (index: number) => void;
  onNext?: () => void;
  onPrevious?: () => void;
  isFetchingNextPage?: boolean;
  hasNextPage?: boolean;
}

/** Half of the web slider height (`h-[50vh]`), minus half of the button. */
const ARROW_TOP = 185;

function formatShortAddress(address?: string | null) {
  if (!address) return "selected address";
  return (
    address
      .split(",")
      .map((s) => s.trim())
      // Filter out parts that are purely numbers (postal codes)
      .filter((s) => !/^\d+$/.test(s))
      // Clean leading house numbers from the first part
      .map((s, idx) => (idx === 0 ? s.replace(/^\d+[\d\-/]*\s+/, "") : s))
      .slice(0, 3)
      .join(", ")
  );
}

function RestaurantSlider({
  restaurants,
  activeIndex,
  onRestaurantChange,
  onNext,
  onPrevious,
  isFetchingNextPage = false,
}: RestaurantSliderProps) {
  const router = useRouter();
  const { width, height } = useWindowDimensions();
  const isTablet = useIsTablet();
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

  // The cards give a little under the finger, then spring back (framer `dragElastic: 0.08`)
  const dragX = useSharedValue(0);
  const dragStyle = useAnimatedStyle(() => ({ transform: [{ translateX: dragX.value * 0.08 }] }));

  const pan = Gesture.Pan()
    .activeOffsetX([-16, 16])
    .failOffsetY([-16, 16])
    .onUpdate((e) => {
      dragX.value = e.translationX;
    })
    .onEnd((e) => {
      dragX.value = withSpring(0, { damping: 20, stiffness: 200 });
      const total = e.translationX + e.velocityX * 0.08;
      if (Math.abs(total) > 40) {
        if (total > 0) runOnJS(handlePrevious)();
        else runOnJS(handleNext)();
      }
    });

  // Which side the next card comes from
  const previousIndex = useRef(activeIndex);
  const direction = useRef(1);
  if (previousIndex.current !== activeIndex) {
    const last = (restaurants?.length ?? 0) - 1;
    const isWrap = last > 1 && Math.abs(activeIndex - previousIndex.current) === last;
    direction.current = activeIndex > previousIndex.current !== isWrap ? 1 : -1;
    previousIndex.current = activeIndex;
  }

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
                <LoadingSpinner size={24} color="rgba(255,255,255,0.2)" />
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
  // A tablet is so wide that the height decides
  const cardWidth = isTablet ? Math.min(width * 0.65, height * 0.32 * 1.35) : width * 0.65;
  const imageHeight = Math.round(cardWidth / 1.35);
  // `clamp(20px, 5vw, 26px)`
  const titleSize = isTablet ? 32 : Math.min(26, Math.max(20, width * 0.05));

  const cardLeft = (width - cardWidth) / 2;
  const nextWidth = cardWidth * 0.6;
  // Where there is room for them, the restaurants before and after it stand at its sides
  const hasNeighbours = isTablet && restaurants.length > 2 && cardLeft > nextWidth + 72;
  const neighbour = (step: 1 | -1) => restaurants[(activeIndex + step + restaurants.length) % restaurants.length]!;
  const arrow = isTablet
    ? { top: imageHeight / 2 - 20, side: Math.max(16, cardLeft - 64) }
    : { top: ARROW_TOP, side: 16 };
  // Web shows a 20px sliver of each neighbour and morphs it into the centre card (shared layout animation)
  const sideOffset = cardWidth / 2 + 18;
  const enterFrom = direction.current * sideOffset;

  return (
    <View className="relative w-full" style={{ minHeight: 400 }}>
      <PrefetchRestaurant slug={restaurant.slug} />
      {hasNeighbours
        ? ([-1, 1] as const).map((step) => (
            <MotiView
              key={`${step}:${neighbour(step).id}`}
              from={{ opacity: 0, translateX: step * 24 }}
              animate={{ opacity: 0.55, translateX: 0 }}
              transition={webTiming(350)}
              className="absolute"
              style={{
                top: (imageHeight - nextWidth / 1.35) / 2,
                left: step < 0 ? cardLeft - 80 - nextWidth : cardLeft + cardWidth + 80,
                width: nextWidth,
              }}
            >
              <Pressable onPress={step < 0 ? handlePrevious : handleNext} className="active:scale-[0.98]">
                <View className="w-full overflow-hidden rounded-[24px]" style={{ height: nextWidth / 1.35 }}>
                  <ImageWithFallback
                    src={neighbour(step).imageUrl ?? ""}
                    placeholderMode="horizontal"
                    className="h-full w-full"
                    contentFit="cover"
                  />
                </View>
                <Text numberOfLines={1} className="mt-3 font-anton text-lg font-semibold uppercase text-white">
                  {neighbour(step).name}
                </Text>
              </Pressable>
            </MotiView>
          ))
        : null}
      <GestureDetector gesture={pan}>
        <Animated.View style={[{ minHeight: 400 }, dragStyle]}>
          <AnimatePresence initial={false}>
            <MotiView
              key={`${restaurant.id}-${activeIndex}`}
              from={{ opacity: 0.3, scale: 0.18, translateX: enterFrom }}
              animate={{ opacity: 1, scale: 1, translateX: 0 }}
              exit={{ opacity: 0, scale: 0.18, translateX: -enterFrom }}
              transition={webTiming(350)}
              style={{ position: "absolute", top: 0, left: cardLeft, width: cardWidth, transformOrigin: "top" }}
            >
              <Pressable onPress={() => openRestaurant(restaurant)} className="active:scale-[0.98]">
                <View
                  className="w-full rounded-[28px] overflow-hidden"
                  style={{ height: imageHeight, boxShadow: "0 0 30px rgba(0,0,0,0.12)" }}
                >
                  <ImageWithFallback
                    src={restaurant.imageUrl ?? "https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=800"}
                    placeholderMode="horizontal"
                    className="w-full h-full"
                    contentFit="cover"
                  />
                </View>
                <MotiView
                  from={{ opacity: 0, translateY: 15 }}
                  animate={{ opacity: 1, translateY: 0 }}
                  transition={webTiming(350)}
                  className="mt-5 w-full"
                >
                  <Text
                    className="font-anton font-semibold text-white uppercase mb-3"
                    style={{ fontSize: titleSize, lineHeight: titleSize, letterSpacing: -titleSize * 0.01 }}
                  >
                    {restaurant.name}
                  </Text>
                  <Text numberOfLines={3} className="text-[12px] text-gray-300 leading-[19.5px] mb-4">
                    {restaurant.description}
                  </Text>
                  <Pressable
                    onPress={() => openRestaurant(restaurant)}
                    hitSlop={10}
                    className="self-start flex-row items-center pl-1 gap-2.5 active:scale-[0.96]"
                  >
                    <Text className="text-[13px] leading-[19.5px] font-bold text-white uppercase">EXPLORE</Text>
                    <ChevronRight size={16} color="#fff" />
                  </Pressable>
                </MotiView>
              </Pressable>
            </MotiView>
          </AnimatePresence>
        </Animated.View>
      </GestureDetector>

      <Pressable
        onPress={handlePrevious}
        className="absolute w-10 h-10 rounded-full bg-white/[0.12] border-2 border-white/30 items-center justify-center z-30 active:scale-95"
        style={{ top: arrow.top, left: arrow.side }}
      >
        <ChevronLeft size={20} color="#fff" />
      </Pressable>
      <Pressable
        onPress={handleNext}
        className="absolute w-10 h-10 rounded-full bg-white/[0.12] border-2 border-white/30 items-center justify-center z-30 active:scale-95"
        style={{ top: arrow.top, right: arrow.side }}
      >
        <ChevronRight size={20} color="#fff" />
      </Pressable>
    </View>
  );
}

export default React.memo(RestaurantSlider);
