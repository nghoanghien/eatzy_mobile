import React, { memo, useCallback, useEffect, useRef, useState, useTransition } from "react";
import { Text, View, useWindowDimensions } from "react-native";
import { useRouter } from "expo-router";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  type SharedValue,
} from "react-native-reanimated";
import type { Restaurant } from "@repo/types";
import { ChevronLeft, ChevronRight, ImageWithFallback, Pressable, type LucideIcon } from "@repo/ui";
import { PrefetchRestaurant } from "@/features/restaurant/components/PrefetchRestaurant";

interface WideRestaurantSliderProps {
  restaurants: Restaurant[];
  activeIndex: number;
  /** After the cards have come to rest. Loads more of them near the end. */
  onChange: (index: number) => void;
  hasMore: boolean;
}

const ARROW = 56;
/** Between an arrow and the edge of the screen, and between an arrow and the cards. */
const ARROW_SPACE = 20;
const RATIO = 1.6;
const SLIDE = { stiffness: 260, damping: 31, mass: 0.9 };
/** When the cards have come to rest. */
const SLIDE_MS = 420;
/** What is written below a photo. */
const WORDS = 150;
/** How many cards are there at each side: the ones in sight at first, then enough for a few quick taps. */
const FIRST_REACH = 1;
const REACH = 3;

interface Sizes {
  room: number;
  centre: number;
  photoHeight: number;
  /** From the middle one to the next, and from there to the one out of sight. */
  step: number;
  stepOut: number;
  /** Of the ones at the sides. */
  scale: number;
}

const wrap = (n: number, count: number) => ((n % count) + count) % count;

/**
 * The restaurant in the middle, the ones before and after it at its sides (web `RestaurantSlider` on a desktop).
 * A tap only moves `position`: every card that comes into sight is there already, and what React has to do waits until
 * they rest. Building a card on the way stopped them for a sixth of a second.
 */
export function WideRestaurantSlider({ restaurants, activeIndex, onChange, hasMore }: WideRestaurantSliderProps) {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const count = restaurants.length;

  // Counts on past the last one, so that every card keeps its own way through the list
  const [at, setAt] = useState(activeIndex);
  const target = useRef(at);
  const position = useSharedValue(at);
  const [, startTransition] = useTransition();
  const [reach, setReach] = useState(FIRST_REACH);
  useEffect(() => {
    const timer = setTimeout(() => startTransition(() => setReach(REACH)), SLIDE_MS);
    return () => clearTimeout(timer);
  }, [startTransition]);

  // Further ones were loaded: what was counted past an end would be another restaurant now
  const lastCount = useRef(count);
  useEffect(() => {
    if (lastCount.current === count) return;
    const index = wrap(target.current, lastCount.current);
    lastCount.current = count;
    if (index === target.current) return;
    target.current = index;
    position.value = index;
    setAt(index);
  }, [count, position]);

  const rest = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(rest.current), []);
  const latest = useRef({ at, reach, count, hasMore, onChange, restaurants });
  latest.current = { at, reach, count, hasMore, onChange, restaurants };

  const go = useCallback(
    (direction: number) => {
      const now = latest.current;
      if (now.count < 2) return;
      const index = wrap(target.current, now.count);
      // The next ones are still to come
      if (direction > 0 && index === now.count - 1 && now.hasMore) return now.onChange(index);
      target.current += direction;
      const next = target.current;
      position.value = withSpring(next, SLIDE);
      clearTimeout(rest.current);
      // So many taps that the card after it is missing
      if (Math.abs(next - now.at) >= now.reach) setAt(next);
      rest.current = setTimeout(() => {
        startTransition(() => {
          setAt(next);
          latest.current.onChange(wrap(next, latest.current.count));
        });
      }, SLIDE_MS);
    },
    [position, startTransition],
  );

  const press = useCallback(
    (n: number, isPhoto: boolean) => {
      if (n !== target.current) {
        if (isPhoto) go(Math.sign(n - target.current));
        return;
      }
      const { restaurants: all } = latest.current;
      const { slug } = all[wrap(n, all.length)]!;
      if (slug) router.push(`/restaurants/${slug}`);
    },
    [go, router],
  );

  const gap = width >= 1000 ? 28 : 16;
  const centre = Math.round(Math.min(400, Math.max(300, width * 0.32)));
  const room = width - 2 * (ARROW + 2 * ARROW_SPACE);
  const beside = Math.min(centre * 0.85, (room - centre - 2 * gap) / 2);
  const photoHeight = Math.round(centre / RATIO);
  const step = centre / 2 + gap + beside / 2;
  const stepOut = beside + gap;
  const scale = beside / centre;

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
      if (Math.abs(total) > 40) runOnJS(go)(total > 0 ? -1 : 1);
    });

  const side = count > 1 ? reach : 0;
  return (
    <View className="w-full">
      <PrefetchRestaurant slug={restaurants[wrap(at, count)]!.slug} />
      <GestureDetector gesture={pan}>
        <Animated.View className="overflow-hidden" style={{ marginHorizontal: ARROW + 2 * ARROW_SPACE }}>
          <Animated.View style={[{ height: photoHeight + WORDS + 12, marginTop: 4 }, dragStyle]}>
            {Array.from({ length: 2 * side + 1 }, (_, i) => at - side + i).map((n) => (
              <Card
                key={n}
                n={n}
                restaurant={restaurants[wrap(n, count)]!}
                position={position}
                onPress={press}
                room={room}
                centre={centre}
                photoHeight={photoHeight}
                step={step}
                stepOut={stepOut}
                scale={scale}
              />
            ))}
          </Animated.View>
        </Animated.View>
      </GestureDetector>

      {count > 1 ? (
        <>
          <Arrow
            icon={ChevronLeft}
            label="Previous restaurant"
            top={photoHeight / 2}
            side="left"
            onPress={() => go(-1)}
          />
          <Arrow icon={ChevronRight} label="Next restaurant" top={photoHeight / 2} side="right" onPress={() => go(1)} />
        </>
      ) : null}
    </View>
  );
}

interface CardProps extends Sizes {
  n: number;
  restaurant: Restaurant;
  /** Which one is in the middle, with what lies between two of them. */
  position: SharedValue<number>;
  onPress: (n: number, isPhoto: boolean) => void;
}

const Card = memo(function Card({ n, restaurant, position, onPress, ...sizes }: CardProps) {
  const { room, centre, photoHeight, step, stepOut, scale } = sizes;
  const place = useAnimatedStyle(() => {
    const away = n - position.value;
    const far = Math.min(Math.abs(away), 3);
    const near = Math.min(far, 1);
    const out = far - near;
    return {
      opacity: Math.max(0, 1 - 0.3 * near - 0.7 * out),
      transform: [{ translateX: Math.sign(away) * (near * step + out * stepOut) }, { scale: 1 - (1 - scale) * near }],
    };
  });
  const words = useAnimatedStyle(() => ({ opacity: Math.max(0, 1 - 2 * Math.abs(n - position.value)) }));

  return (
    <Animated.View
      className="absolute"
      style={[
        { left: (room - centre) / 2, width: centre, transformOrigin: `50% ${Math.round(photoHeight / 2)}px` },
        place,
      ]}
    >
      <Pressable onPress={() => onPress(n, true)} accessibilityLabel={restaurant.name} className="active:scale-[0.98]">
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
      <Animated.View className="mt-6" style={words}>
        <Pressable onPress={() => onPress(n, false)} className="active:scale-[0.98]">
          <Text
            numberOfLines={2}
            className="mb-2 font-anton text-[32px] font-semibold uppercase leading-[38px] text-white"
            style={{ letterSpacing: -0.3 }}
          >
            {restaurant.name}
          </Text>
          <Text numberOfLines={3} className="mb-3 text-sm leading-[21px] text-gray-300">
            {restaurant.description}
          </Text>
          <View className="flex-row items-center gap-2.5">
            <Text className="text-sm font-bold uppercase text-white">Explore</Text>
            <ChevronRight size={18} color="#fff" />
          </View>
        </Pressable>
      </Animated.View>
    </Animated.View>
  );
});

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
