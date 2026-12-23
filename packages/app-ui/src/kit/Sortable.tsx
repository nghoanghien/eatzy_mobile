import React, { useLayoutEffect, useMemo, type ReactNode } from "react";
import { View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";
import { GripVertical } from "@repo/ui";
import { haptic } from "@repo/ui";

const STEP = { duration: 180 };

interface Drag {
  /** Of every row, in the order of the rows. */
  heights: SharedValue<number[]>;
  /** The row under the finger, or -1. */
  from: SharedValue<number>;
  /** Where it would land. */
  to: SharedValue<number>;
  y: SharedValue<number>;
}

interface SortableProps<T> {
  items: readonly T[];
  keyOf: (item: T) => string;
  onMove: (from: number, to: number) => void;
  gap?: number;
  /** `handle` is what the row is dragged by. */
  children: (item: T, index: number, handle: ReactNode) => ReactNode;
}

/** Without `??`: inside a loop its helper variable ends up outside of the worklet, and a release build stops on it. */
function heightOf(heights: number[], index: number) {
  "worklet";
  return heights[index] || 0;
}

/** A short list whose rows can be put in another order. The others make room while one of them is moved. */
export function Sortable<T>({ items, keyOf, onMove, gap = 12, children }: SortableProps<T>) {
  const heights = useSharedValue<number[]>([]);
  const from = useSharedValue(-1);
  const to = useSharedValue(-1);
  const y = useSharedValue(0);
  const drag = useMemo(() => ({ heights, from, to, y }), [from, heights, to, y]);
  const order = items.map(keyOf).join("|");
  useLayoutEffect(() => {
    // The rows are in their new places now
    from.value = -1;
    to.value = -1;
    y.value = 0;
  }, [from, order, to, y]);

  return (
    <View style={{ gap }}>
      {items.map((item, index) => (
        <Row key={keyOf(item)} index={index} count={items.length} gap={gap} drag={drag} onMove={onMove}>
          {(handle) => children(item, index, handle)}
        </Row>
      ))}
    </View>
  );
}

interface RowProps {
  index: number;
  count: number;
  gap: number;
  drag: Drag;
  onMove: (from: number, to: number) => void;
  children: (handle: ReactNode) => ReactNode;
}

function Row({ index, count, gap, drag, onMove, children }: RowProps) {
  const { heights, from, to, y } = drag;
  const tick = () => haptic.selection();

  const pan = Gesture.Pan()
    .minDistance(3)
    .hitSlop(8)
    .onStart(() => {
      from.value = index;
      to.value = index;
      y.value = 0;
      runOnJS(tick)();
    })
    .onUpdate((e) => {
      if (from.value !== index) return;
      // Not past the first or the last place
      let above = 0;
      let below = 0;
      for (let i = 0; i < count; i++) {
        const step = heightOf(heights.value, i) + gap;
        if (i < index) above += step;
        if (i > index) below += step;
      }
      y.value = Math.max(-above, Math.min(below, e.translationY));
      let next = index;
      let passed = 0;
      while (next < count - 1 && y.value > passed + (heightOf(heights.value, next + 1) + gap) / 2) {
        next++;
        passed += heightOf(heights.value, next) + gap;
      }
      if (next === index)
        while (next > 0 && y.value < passed - (heightOf(heights.value, next - 1) + gap) / 2) {
          next--;
          passed -= heightOf(heights.value, next) + gap;
        }
      if (next !== to.value) {
        to.value = next;
        runOnJS(tick)();
      }
    })
    .onFinalize(() => {
      if (from.value !== index) return;
      const target = to.value;
      let rest = 0;
      for (let i = index + 1; i <= target; i++) rest += heightOf(heights.value, i) + gap;
      for (let i = target; i < index; i++) rest -= heightOf(heights.value, i) + gap;
      y.value = withTiming(rest, STEP, (isDone) => {
        if (target === index || !isDone) {
          from.value = -1;
          to.value = -1;
        } else runOnJS(onMove)(index, target);
      });
    });

  const place = useAnimatedStyle(() => {
    const moved = from.value;
    if (moved === index) return { transform: [{ translateY: y.value }, { scale: 1.02 }], zIndex: 10 };
    // Not animated: this is when the rows really changed places
    if (moved < 0) return { transform: [{ translateY: 0 }, { scale: 1 }], zIndex: 0 };
    const room = heightOf(heights.value, moved) + gap;
    const shift = index > moved && index <= to.value ? -room : index < moved && index >= to.value ? room : 0;
    return { transform: [{ translateY: withTiming(shift, STEP) }, { scale: 1 }], zIndex: 0 };
  }, [count, gap, index]);

  return (
    <Animated.View
      style={place}
      onLayout={(e) => {
        const { height } = e.nativeEvent.layout;
        heights.modify((all) => {
          "worklet";
          all[index] = height;
          return all;
        });
      }}
    >
      {children(
        <GestureDetector gesture={pan}>
          <View
            // The sheet around it stays where it is, see `isPullable` of `OverlayPanel`
            nativeID="own-drag"
            accessible
            accessibilityLabel="Move"
            accessibilityHint="Drag up or down to change the order"
            accessibilityActions={[{ name: "decrement" }, { name: "increment" }]}
            onAccessibilityAction={(e) => {
              const target = index + (e.nativeEvent.actionName === "increment" ? 1 : -1);
              if (target >= 0 && target < count) onMove(index, target);
            }}
            className="h-9 w-7 items-center justify-center"
          >
            <GripVertical size={18} color="#9CA3AF" />
          </View>
        </GestureDetector>,
      )}
    </Animated.View>
  );
}

/** The same rows, with one of them in another place. */
export function moved<T>(rows: readonly T[], from: number, to: number): T[] {
  const next = [...rows];
  next.splice(to, 0, ...next.splice(from, 1));
  return next;
}
