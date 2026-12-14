import React, { useRef } from "react";
import { Text, View, useWindowDimensions } from "react-native";
import { useRouter } from "expo-router";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, { runOnJS, useAnimatedStyle, useSharedValue, withSpring } from "react-native-reanimated";
import type { Restaurant } from "@repo/types";
import { ChevronLeft, ChevronRight, ImageWithFallback, MotiView, Pressable, type LucideIcon } from "@repo/ui";
import { webTiming } from "@repo/app-ui";
import { PrefetchRestaurant } from "@/features/restaurant/components/PrefetchRestaurant";

interface WideRestaurantSliderProps {
  restaurants: Restaurant[];
  activeIndex: number;
  onNext: () => void;
  onPrevious: () => void;
}

const ARROW = 56;
/** Between an arrow and the edge of the screen, and between an arrow and the cards. */
const ARROW_SPACE = 20;
const RATIO = 1.6;
/** Two at each side of the one in the middle: the outer ones are out of sight, on their way in. */
const PLACES = [-2, -1, 0, 1, 2];
const SLIDE = { type: "spring", stiffness: 170, damping: 24, mass: 0.9 } as const;

/** The restaurant in the middle, the ones before and after it at its sides (web `RestaurantSlider` on a desktop). */
export function WideRestaurantSlider({ restaurants, activeIndex, onNext, onPrevious }: WideRestaurantSliderProps) {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const count = restaurants.length;

  // Counts on past the last one, so that every card keeps its own way through the list
  const place = useRef({ index: activeIndex, at: activeIndex });
  if (place.current.index !== activeIndex) {
    const step = activeIndex - place.current.index;
    const isWrap = count > 2 && Math.abs(step) === count - 1;
    place.current = { index: activeIndex, at: place.current.at + (isWrap ? -Math.sign(step) : step) };
  }
  const { at } = place.current;
  const restaurantAt = (n: number) => restaurants[((n % count) + count) % count]!;
  const active = restaurantAt(at);

  const gap = width >= 1000 ? 28 : 16;
  const centre = Math.round(Math.min(400, Math.max(300, width * 0.32)));
  const room = width - 2 * (ARROW + 2 * ARROW_SPACE);
  const beside = Math.min(centre * 0.85, (room - centre - 2 * gap) / 2);
  const photoHeight = Math.round(centre / RATIO);
  const step = centre / 2 + gap + beside / 2;

  const dragX = useSharedValue(0);
  const dragStyle = useAnimatedStyle(() => ({ transform: [{ translateX: dragX.value * 0.25 }] }));
  const pan = Gesture.Pan()
    .enabled(count > 1)
    .activeOffsetX([-16, 16])
    .failOffsetY([-16, 16])
    .onUpdate((e) => {
      dragX.value = e.translationX;
    })
    .onEnd((e) => {
      dragX.value = withSpring(0, { damping: 20, stiffness: 200 });
      const total = e.translationX + e.velocityX * 0.08;
      if (Math.abs(total) > 40) runOnJS(total > 0 ? onPrevious : onNext)();
    });

  const open = () => {
    if (active.slug) router.push(`/restaurants/${active.slug}`);
  };

  return (
    <View className="w-full">
      <PrefetchRestaurant slug={active.slug} />
      <GestureDetector gesture={pan}>
        <Animated.View className="overflow-hidden" style={{ marginHorizontal: ARROW + 2 * ARROW_SPACE }}>
          <Animated.View style={[{ height: photoHeight + 12, marginTop: 4 }, dragStyle]}>
            {PLACES.filter((offset) => count > 1 || offset === 0).map((offset) => {
              const restaurant = restaurantAt(at + offset);
              const isActive = offset === 0;
              const motion = {
                translateX:
                  Math.sign(offset) * step + (Math.abs(offset) === 2 ? Math.sign(offset) * (beside + gap) : 0),
                scale: isActive ? 1 : beside / centre,
                opacity: isActive ? 1 : Math.abs(offset) === 1 ? 0.7 : 0,
              };
              return (
                <MotiView
                  key={at + offset}
                  from={motion}
                  animate={motion}
                  transition={SLIDE}
                  pointerEvents={Math.abs(offset) === 2 ? "none" : "auto"}
                  className="absolute"
                  style={{ left: (room - centre) / 2, width: centre }}
                >
                  <Pressable
                    onPress={isActive ? open : offset < 0 ? onPrevious : onNext}
                    accessibilityLabel={isActive ? `Open ${restaurant.name}` : restaurant.name}
                    className="active:scale-[0.98]"
                  >
                    <View
                      className="w-full overflow-hidden rounded-[30px] bg-white/10"
                      style={{ height: photoHeight, boxShadow: "0 12px 30px rgba(0,0,0,0.3)" }}
                    >
                      <ImageWithFallback
                        src={restaurant.imageUrl ?? ""}
                        placeholderMode="horizontal"
                        className="h-full w-full"
                        contentFit="cover"
                      />
                    </View>
                  </Pressable>
                </MotiView>
              );
            })}
          </Animated.View>
        </Animated.View>
      </GestureDetector>

      <MotiView
        key={active.id}
        from={{ opacity: 0, translateY: 12 }}
        animate={{ opacity: 1, translateY: 0 }}
        transition={webTiming(350)}
        className="mt-3 self-center"
        style={{ width: centre }}
      >
        <Pressable onPress={open} className="active:scale-[0.98]">
          <Text
            numberOfLines={2}
            className="mb-2 font-anton text-[32px] font-semibold uppercase leading-[38px] text-white"
            style={{ letterSpacing: -0.3 }}
          >
            {active.name}
          </Text>
          <Text numberOfLines={3} className="mb-3 text-sm leading-[21px] text-gray-300">
            {active.description}
          </Text>
          <View className="flex-row items-center gap-2.5">
            <Text className="text-sm font-bold uppercase text-white">Explore</Text>
            <ChevronRight size={18} color="#fff" />
          </View>
        </Pressable>
      </MotiView>

      {count > 1 ? (
        <>
          <Arrow
            icon={ChevronLeft}
            label="Previous restaurant"
            top={photoHeight / 2}
            side="left"
            onPress={onPrevious}
          />
          <Arrow icon={ChevronRight} label="Next restaurant" top={photoHeight / 2} side="right" onPress={onNext} />
        </>
      ) : null}
    </View>
  );
}

interface ArrowProps {
  icon: LucideIcon;
  label: string;
  /** Of its middle. */
  top: number;
  side: "left" | "right";
  onPress: () => void;
}

function Arrow({ icon: Icon, label, top, side, onPress }: ArrowProps) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityLabel={label}
      className="absolute z-30 items-center justify-center rounded-full border-2 border-white/30 bg-white/[0.12] active:scale-95 active:bg-white/25"
      style={{ width: ARROW, height: ARROW, top: top + 4 - ARROW / 2, [side]: ARROW_SPACE }}
    >
      <Icon size={26} color="#fff" />
    </Pressable>
  );
}
