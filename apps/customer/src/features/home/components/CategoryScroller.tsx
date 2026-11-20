import React, { useCallback, useEffect, useMemo, useRef } from "react";
import {
  Pressable,
  View,
  useWindowDimensions,
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from "react-native";
import Svg, { Line } from "react-native-svg";
import Animated, {
  Extrapolation,
  interpolate,
  interpolateColor,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
  type SharedValue,
} from "react-native-reanimated";
import type { RestaurantCategory } from "@repo/types";

interface CategoryScrollerProps {
  categories: RestaurantCategory[];
  activeIndex: number;
  onCategoryChange: (index: number) => void;
}

const ITEM_SPACING = 40;
const CONTAINER_HEIGHT = 160;
const SCALE_RANGE = 120;
const RULER_SEGMENT = 500;

interface ItemLayout {
  x: number;
  width: number;
}

interface CategoryItemProps {
  name: string;
  isActive: boolean;
  layout: ItemLayout | undefined;
  scrollX: SharedValue<number>;
  screenWidth: number;
  onPress: () => void;
  onLayout: (e: LayoutChangeEvent) => void;
}

/** Single category label — scales and brightens as it approaches the screen centre. */
function CategoryItem({ name, isActive, layout, scrollX, screenWidth, onPress, onLayout }: CategoryItemProps) {
  const style = useAnimatedStyle(() => {
    if (!layout) return { transform: [{ scale: 1 }] };
    const centre = layout.x + layout.width / 2 - scrollX.value;
    const distance = Math.abs(centre - screenWidth / 2);
    return {
      opacity: interpolate(distance, [0, SCALE_RANGE], [1, 0.7], Extrapolation.CLAMP),
      transform: [{ scale: interpolate(distance, [0, SCALE_RANGE], [1.5, 1], Extrapolation.CLAMP) }],
    };
  });

  const textStyle = useAnimatedStyle(() => {
    if (!layout) return { color: "#8a8a8a" };
    const centre = layout.x + layout.width / 2 - scrollX.value;
    const distance = Math.abs(centre - screenWidth / 2);
    return { color: interpolateColor(distance, [0, SCALE_RANGE * 0.6], ["#FFFFFF", "#8a8a8a"]) };
  });

  return (
    <Pressable onPress={onPress} onLayout={onLayout} style={{ flexShrink: 0 }}>
      <Animated.View style={style}>
        <Animated.Text
          numberOfLines={1}
          className="font-anton uppercase"
          style={[
            textStyle,
            {
              fontSize: 32,
              lineHeight: 36,
              letterSpacing: -0.3,
              textShadowColor: isActive ? "rgba(0,0,0,0.8)" : "rgba(0,0,0,0.6)",
              textShadowRadius: isActive ? 20 : 10,
              textShadowOffset: { width: 0, height: 2 },
            },
          ]}
        >
          {name}
        </Animated.Text>
      </Animated.View>
    </Pressable>
  );
}

/** Ruler ticks that slide with the scroll position (1.5x parallax like the web). */
function Ruler({ scrollX, width }: { scrollX: SharedValue<number>; width: number }) {
  const segments = Math.ceil((width + RULER_SEGMENT) / RULER_SEGMENT) + 1;
  const style = useAnimatedStyle(() => ({
    transform: [{ translateX: -((scrollX.value * 1.5) % RULER_SEGMENT) }],
  }));

  const ticks = useMemo(() => {
    const out: { x: number; h: number }[] = [];
    for (let s = 0; s < segments; s++) {
      for (let i = 0; i < 100; i++) {
        const isMajor = i % 20 === 0;
        const isMedium = i % 10 === 0;
        out.push({ x: s * RULER_SEGMENT + i * 5, h: isMajor ? 38.2 : isMedium ? 27 : 16 });
      }
    }
    return out;
  }, [segments]);

  return (
    <Animated.View
      style={[{ height: 48, width: segments * RULER_SEGMENT, position: "absolute", bottom: -32, left: 0 }, style]}
    >
      <Svg width={segments * RULER_SEGMENT} height={48}>
        {ticks.map((t) => (
          <Line key={t.x} x1={t.x} x2={t.x} y1={48} y2={48 - t.h} stroke="rgba(255,255,255,0.4)" strokeWidth={1.4} />
        ))}
      </Svg>
    </Animated.View>
  );
}

export default function CategoryScroller({ categories, activeIndex, onCategoryChange }: CategoryScrollerProps) {
  const { width: screenWidth } = useWindowDimensions();
  const scrollRef = useRef<Animated.ScrollView>(null);
  const scrollX = useSharedValue(0);
  const layouts = useRef<Record<number, ItemLayout>>({});
  const layoutCount = useRef(0);
  const isUserScrolling = useRef(false);
  const [layoutVersion, bumpLayoutVersion] = React.useReducer((n: number) => n + 1, 0);

  const count = categories.length;
  const infinite = useMemo(() => [...categories, ...categories, ...categories], [categories]);

  const scrollToDisplayIndex = useCallback(
    (displayIndex: number, animated = true) => {
      const l = layouts.current[displayIndex];
      if (!l) return;
      scrollRef.current?.scrollTo({ x: l.x + l.width / 2 - screenWidth / 2, animated });
    },
    [screenWidth]
  );

  // Align active category (middle set) to the screen centre
  useEffect(() => {
    if (isUserScrolling.current) return;
    scrollToDisplayIndex(count + activeIndex);
  }, [activeIndex, count, layoutVersion, scrollToDisplayIndex]);

  const handleItemLayout = (displayIndex: number) => (e: LayoutChangeEvent) => {
    const { x, width } = e.nativeEvent.layout;
    layouts.current[displayIndex] = { x, width };
    layoutCount.current += 1;
    if (layoutCount.current === infinite.length) {
      bumpLayoutVersion();
      scrollToDisplayIndex(count + activeIndex, false);
    }
  };

  const settle = (offsetX: number) => {
    isUserScrolling.current = false;
    const centreX = offsetX + screenWidth / 2;
    let closest = count + activeIndex;
    let min = Infinity;
    Object.entries(layouts.current).forEach(([key, l]) => {
      const d = Math.abs(l.x + l.width / 2 - centreX);
      if (d < min) {
        min = d;
        closest = Number(key);
      }
    });
    const actual = closest % count;
    // Re-centre onto the middle set so the loop feels infinite
    scrollToDisplayIndex(count + actual, closest >= count && closest < count * 2);
    if (actual !== activeIndex) onCategoryChange(actual);
  };

  const scrollHandler = useAnimatedScrollHandler({
    onScroll: (e) => {
      scrollX.value = e.contentOffset.x;
    },
  });

  const onMomentumEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => settle(e.nativeEvent.contentOffset.x);

  return (
    <View className="relative w-full overflow-hidden" style={{ height: CONTAINER_HEIGHT }}>
      {/* Category text layer */}
      <View className="absolute left-0 right-0 bottom-2 z-20" style={{ height: 120, justifyContent: "flex-end" }}>
        <Animated.ScrollView
          ref={scrollRef}
          horizontal
          showsHorizontalScrollIndicator={false}
          onScroll={scrollHandler}
          scrollEventThrottle={16}
          onScrollBeginDrag={() => {
            isUserScrolling.current = true;
          }}
          onMomentumScrollEnd={onMomentumEnd}
          onScrollEndDrag={(e) => {
            // Without momentum the momentum-end event never fires
            const v = e.nativeEvent.velocity?.x ?? 0;
            if (Math.abs(v) < 0.1) settle(e.nativeEvent.contentOffset.x);
          }}
          decelerationRate="fast"
          contentContainerStyle={{ paddingHorizontal: screenWidth / 2, alignItems: "flex-end", gap: ITEM_SPACING }}
        >
          {infinite.map((category, displayIndex) => (
            <CategoryItem
              key={`${category.id}-${displayIndex}`}
              name={category.name}
              isActive={displayIndex % count === activeIndex && displayIndex >= count && displayIndex < count * 2}
              layout={layouts.current[displayIndex]}
              scrollX={scrollX}
              screenWidth={screenWidth}
              onLayout={handleItemLayout(displayIndex)}
              onPress={() => {
                const actual = displayIndex % count;
                if (actual !== activeIndex) onCategoryChange(actual);
                else scrollToDisplayIndex(count + actual);
              }}
            />
          ))}
        </Animated.ScrollView>
      </View>

      {/* Ruler + centre indicator */}
      <View pointerEvents="none" className="absolute inset-0 z-10" style={{ overflow: "hidden" }}>
        <Ruler scrollX={scrollX} width={screenWidth} />
        <View className="absolute left-1/2 top-24 -ml-[1.4px]">
          <View className="w-[2.8px] h-12 bg-white rounded-full" />
        </View>
        <View className="absolute left-1/2 -ml-px" style={{ bottom: 16, width: 2, height: 24, backgroundColor: "#22c55e" }} />
      </View>
    </View>
  );
}
