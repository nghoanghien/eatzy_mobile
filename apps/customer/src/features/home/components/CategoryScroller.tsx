import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Text,
  View,
  useWindowDimensions,
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from "react-native";
import { Pressable } from "@repo/ui";
import { useIdleReady, useIsTablet, useParts } from "@repo/app-ui";
import Svg, { Path } from "react-native-svg";
import Animated, {
  interpolateColor,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
  type SharedValue,
} from "react-native-reanimated";
import type { RestaurantCategory } from "@repo/types";

interface CategoryScrollerProps {
  categories: RestaurantCategory[];
  activeIndex: number;
  onCategoryChange: (index: number) => void;
}

interface ScrollerSize {
  gap: number;
  height: number;
  /** Baseline of the labels: web `bottom-*` + `pb-12`. */
  labelBottom: number;
  fontSize: number;
  /** How much wider/taller the centred label is than the others. */
  growth: number;
  /** So many labels at both sides of the active one move from the start. The others are out of sight. */
  firstLive: number;
}

const PHONE: ScrollerSize = { gap: 40, height: 160, labelBottom: 56, fontSize: 28, growth: 40 / 28 - 1, firstLive: 2 };
const TABLET: ScrollerSize = { gap: 60, height: 240, labelBottom: 88, fontSize: 54, growth: 80 / 54 - 1, firstLive: 4 };
export const useScrollerSize = () => (useIsTablet() ? TABLET : PHONE);

const RULER_SEGMENT = 500;
const RULER_HEIGHT = 48;

/** `x` leaves out the empty half screen before the first label, so that turning the device changes nothing. */
interface ItemLayout {
  x: number;
  width: number;
}

/** Further away from the centre than that a label is out of sight, and does not follow every frame. */
const IN_SIGHT = 6;

/** Which two labels the screen centre lies between (`left`, `left + 1`) and how far along (0..1). */
interface Focus {
  left: number;
  t: number;
  leftWidth: number;
  rightWidth: number;
}

const FAR = { opacity: 0.7, transform: [{ translateX: 0 }, { scale: 1 }] };
const FAR_INK = "#8a8a8a";

interface CategoryItemProps {
  name: string;
  index: number;
  size: ScrollerSize;
  focus: SharedValue<Focus>;
  /** Follows the scrolling. Until then it looks like one that is far from the centre. */
  isLive: boolean;
  onPress: (index: number) => void;
  onLayout: (index: number, e: LayoutChangeEvent) => void;
}

const labelStyle = (fontSize: number) => ({
  fontSize,
  lineHeight: fontSize,
  letterSpacing: -0.01 * fontSize,
  textShadowColor: "rgba(0,0,0,0.7)",
  textShadowRadius: 14,
  textShadowOffset: { width: 0, height: 2 },
});

const CategoryItem = React.memo(function CategoryItem({ isLive, onPress, onLayout, ...label }: CategoryItemProps) {
  const { index, name, size } = label;
  return (
    <Pressable onPress={() => onPress(index)} onLayout={(e) => onLayout(index, e)} style={{ flexShrink: 0 }}>
      {isLive ? (
        <LiveLabel {...label} />
      ) : (
        <View style={{ opacity: FAR.opacity }}>
          <Text
            numberOfLines={1}
            className="font-anton font-bold uppercase"
            style={[labelStyle(size.fontSize), { color: FAR_INK }]}
          >
            {name}
          </Text>
        </View>
      )}
    </Pressable>
  );
});

/** Grows and turns white as it reaches the screen centre. */
function LiveLabel({ name, index, size, focus }: Pick<CategoryItemProps, "name" | "index" | "size" | "focus">) {
  const { growth, fontSize } = size;
  const style = useAnimatedStyle(() => {
    const { left, t, leftWidth, rightWidth } = focus.value;
    if (Math.abs(index - left) > IN_SIGHT) return FAR;
    const weight = index === left ? 1 - t : index === left + 1 ? t : 0;

    // The web changes the real font size, so neighbours are pushed away and the 40px gap is kept.
    // Scaling does not take part in layout: reproduce the push with a translation.
    const leftGrowth = (leftWidth * growth * (1 - t)) / 2;
    const rightGrowth = (rightWidth * growth * t) / 2;
    const shift =
      (index > left ? leftGrowth : index < left ? -leftGrowth : 0) +
      (index > left + 1 ? rightGrowth : index < left + 1 ? -rightGrowth : 0);

    return {
      opacity: 0.7 + 0.3 * weight,
      transform: [{ translateX: shift }, { scale: 1 + growth * weight }],
    };
  });

  const textStyle = useAnimatedStyle(() => {
    const { left, t } = focus.value;
    const weight = index === left ? 1 - t : index === left + 1 ? t : 0;
    return { color: interpolateColor(weight, [0.3, 0.8], [FAR_INK, "#FFFFFF"]) };
  });

  return (
    <Animated.View style={[{ transformOrigin: "bottom" }, style]}>
      <Animated.Text
        numberOfLines={1}
        className="font-anton font-bold uppercase"
        style={[labelStyle(fontSize), textStyle]}
      >
        {name}
      </Animated.Text>
    </Animated.View>
  );
}

/** Ruler ticks that slide with the scroll position (1.5x parallax like the web). */
const Ruler = React.memo(function Ruler({ scrollX, width }: { scrollX: SharedValue<number>; width: number }) {
  const segments = Math.ceil((width + RULER_SEGMENT) / RULER_SEGMENT) + 1;
  const rulerWidth = segments * RULER_SEGMENT;
  const style = useAnimatedStyle(() => ({
    transform: [{ translateX: -((((scrollX.value * 1.5) % RULER_SEGMENT) + RULER_SEGMENT) % RULER_SEGMENT) }],
  }));

  // One path instead of 300 <Line> nodes: same picture, a single native view to move
  const d = useMemo(() => {
    let path = "";
    for (let i = 0; i < segments * 100; i++) {
      const h = i % 20 === 0 ? 38.2 : i % 10 === 0 ? 27 : 16;
      path += `M${i * 5} ${RULER_HEIGHT}V${RULER_HEIGHT - h}`;
    }
    return path;
  }, [segments]);

  return (
    <Animated.View style={[{ height: RULER_HEIGHT, width: rulerWidth, position: "absolute", bottom: 16, left: 0 }, style]}>
      <Svg width={rulerWidth} height={RULER_HEIGHT}>
        <Path d={d} stroke="rgba(255,255,255,0.4)" strokeWidth={1.4} />
      </Svg>
    </Animated.View>
  );
});

function CategoryScroller({ categories, activeIndex, onCategoryChange }: CategoryScrollerProps) {
  const { width: screenWidth } = useWindowDimensions();
  const size = useScrollerSize();
  const scrollRef = useRef<Animated.ScrollView>(null);
  const scrollX = useSharedValue(0);
  const itemLayouts = useSharedValue<ItemLayout[]>([]);
  const layouts = useRef<Record<number, ItemLayout>>({});
  const hasAligned = useRef(false);
  const isUserScrolling = useRef(false);

  const count = categories.length;
  // Three copies make the list feel endless; the middle one holds the active label
  const infinite = useMemo(() => [...categories, ...categories, ...categories], [categories]);

  const focus = useDerivedValue<Focus>(() => {
    const items = itemLayouts.value;
    if (items.length === 0) return { left: -10, t: 0, leftWidth: 0, rightWidth: 0 };
    const centre = scrollX.value;
    const middleOf = (i: number) => items[i].x + items[i].width / 2;

    let left = 0;
    while (left < items.length - 2 && middleOf(left + 1) <= centre) left++;
    const next = Math.min(left + 1, items.length - 1);
    const span = middleOf(next) - middleOf(left);
    const t = span > 0 ? Math.min(1, Math.max(0, (centre - middleOf(left)) / span)) : 0;
    return { left, t, leftWidth: items[left].width, rightWidth: items[next].width };
  });

  const scrollToDisplayIndex = useCallback(
    (displayIndex: number, animated = true) => {
      const l = layouts.current[displayIndex];
      if (!l) return;
      scrollRef.current?.scrollTo({ x: l.x + l.width / 2, animated });
    },
    []
  );

  // Making a label move takes much longer than drawing it: those out of sight can wait, but not for a finger
  const isPrepared = useIdleReady(500);
  const [isUsed, setIsUsed] = useState(false);
  const [firstIndex] = useState(count + activeIndex);
  // One more at both sides each time: all of them in one go held everything up for a third of a second
  const furthest = Math.max(firstIndex, infinite.length - 1 - firstIndex);
  const reach = size.firstLive + useParts(isPrepared ? furthest - size.firstLive : 0, 0);

  /** The one that is on its way to the centre or there already, before the page knows of it. */
  const heading = useRef(activeIndex);

  // Align active category (middle set) to the screen centre
  useEffect(() => {
    if (heading.current === activeIndex) return;
    heading.current = activeIndex;
    setIsUsed(true);
    if (isUserScrolling.current || !hasAligned.current) return;
    scrollToDisplayIndex(count + activeIndex);
  }, [activeIndex, count, scrollToDisplayIndex]);

  const handleItemLayout = (displayIndex: number, e: LayoutChangeEvent) => {
    const { x, width } = e.nativeEvent.layout;
    layouts.current[displayIndex] = { x: x - screenWidth / 2, width };
    if (Object.keys(layouts.current).length < infinite.length) return;

    itemLayouts.value = infinite.map((_, i) => layouts.current[i]);
    if (hasAligned.current) return;
    const l = layouts.current[count + activeIndex];
    scrollX.value = l.x + l.width / 2;
    alignOnce();
  };

  // The first jump only works once both the labels and the scrollable width are known, in either order
  const contentWidth = useRef(0);
  const alignOnce = () => {
    if (hasAligned.current || contentWidth.current <= screenWidth * 1.5) return;
    if (Object.keys(layouts.current).length < infinite.length) return;
    hasAligned.current = true;
    requestAnimationFrame(() => scrollToDisplayIndex(count + activeIndex, false));
  };

  const settle = (offsetX: number) => {
    isUserScrolling.current = false;
    let closest = count + activeIndex;
    let min = Infinity;
    Object.entries(layouts.current).forEach(([key, l]) => {
      const d = Math.abs(l.x + l.width / 2 - offsetX);
      if (d < min) {
        min = d;
        closest = Number(key);
      }
    });
    const actual = closest % count;
    // Re-centre onto the middle set so the loop feels infinite
    scrollToDisplayIndex(count + actual, closest >= count && closest < count * 2);
    if (actual !== heading.current) {
      heading.current = actual;
      onCategoryChange(actual);
    }
  };

  const press = (displayIndex: number) => {
    setIsUsed(true);
    const actual = displayIndex % count;
    const copy = Math.floor(displayIndex / count);
    // Of another copy: everything moves over by whole copies first, which looks the same, and it is as near as it seemed
    const first = layouts.current[0];
    const second = layouts.current[count];
    if (copy !== 1 && first && second)
      scrollRef.current?.scrollTo({ x: scrollX.value + (1 - copy) * (second.x - first.x), animated: false });
    scrollToDisplayIndex(count + actual);
    if (actual === heading.current) return;
    heading.current = actual;
    onCategoryChange(actual);
  };

  // The same functions every time, so that a change of category does not draw all the labels again
  const latest = useRef({ press, handleItemLayout });
  latest.current = { press, handleItemLayout };
  const onItemPress = useCallback((i: number) => latest.current.press(i), []);
  const onItemLayout = useCallback((i: number, e: LayoutChangeEvent) => latest.current.handleItemLayout(i, e), []);

  const scrollHandler = useAnimatedScrollHandler({
    onScroll: (e) => {
      scrollX.value = e.contentOffset.x;
    },
  });

  const onMomentumEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (isUserScrolling.current) settle(e.nativeEvent.contentOffset.x);
  };

  return (
    <View className="relative w-full overflow-hidden" style={{ height: size.height }}>
      {/* Ruler + centre indicator */}
      <View pointerEvents="none" className="absolute inset-0">
        <Ruler scrollX={scrollX} width={screenWidth} />
        <View className="absolute left-1/2 -ml-[1.4px] w-[2.8px] h-12 bg-white rounded-full" style={{ top: size.height - 32 }} />
      </View>

      {/* Category text layer (full height so the ruler can be dragged too) */}
      <Animated.ScrollView
        ref={scrollRef}
        horizontal
        showsHorizontalScrollIndicator={false}
        overScrollMode="never"
        onContentSizeChange={(w) => {
          contentWidth.current = w;
          alignOnce();
        }}
        onScroll={scrollHandler}
        scrollEventThrottle={16}
        onScrollBeginDrag={() => {
          isUserScrolling.current = true;
          setIsUsed(true);
        }}
        onMomentumScrollEnd={onMomentumEnd}
        onScrollEndDrag={(e) => {
          // Without momentum the momentum-end event never fires
          const v = e.nativeEvent.velocity?.x ?? 0;
          if (Math.abs(v) < 0.1) settle(e.nativeEvent.contentOffset.x);
        }}
        decelerationRate="fast"
        style={{ height: size.height }}
        contentContainerStyle={{
          paddingHorizontal: screenWidth / 2,
          paddingBottom: size.labelBottom,
          alignItems: "flex-end",
          gap: size.gap,
        }}
      >
        {infinite.map((category, displayIndex) => (
          <CategoryItem
            key={`${category.id}-${displayIndex}`}
            name={category.name}
            index={displayIndex}
            size={size}
            focus={focus}
            isLive={isUsed || Math.abs(displayIndex - firstIndex) <= reach}
            onLayout={onItemLayout}
            onPress={onItemPress}
          />
        ))}
      </Animated.ScrollView>
    </View>
  );
}

export default React.memo(CategoryScroller);
