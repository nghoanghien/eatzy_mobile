import React, { useLayoutEffect, useMemo, useRef, type ReactNode } from "react";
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
  /** By the keys of the rows. */
  heights: SharedValue<Record<string, number>>;
  /** The keys, in the order in which the rows are seen: the one under the finger already changes it. */
  order: SharedValue<string[]>;
  /** The row under the finger, or "". */
  held: SharedValue<string>;
  /** How far that one is from where the layout puts it. */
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

/** Of a row in a list with this order. Without `??`: a release build stops on it inside a loop of a worklet. */
function topOf(key: string, order: readonly string[], heights: Record<string, number>, gap: number) {
  "worklet";
  let top = 0;
  for (let i = 0; i < order.length; i++) {
    if (order[i] === key) return top;
    top += (heights[order[i]!] || 0) + gap;
  }
  return 0;
}

/** Without the rows that are gone, and with the new ones at the end. */
function laidOut(before: string[], keys: string[]) {
  const kept = before.filter((key) => keys.includes(key));
  if (kept.length === keys.length && kept.length === before.length) return before;
  return [...kept, ...keys.filter((key) => !kept.includes(key))];
}

/**
 * A short list whose rows can be put in another order. The others make room while one of them is moved.
 *
 * The rows never change places in the layout, they are only shown elsewhere: a new layout and the end of the movement
 * would not come in the same frame, and the list would flash.
 */
export function Sortable<T>({ items, keyOf, onMove, gap = 12, children }: SortableProps<T>) {
  const keys = items.map(keyOf);
  const joined = keys.join("|");
  const layout = useRef(keys);
  layout.current = laidOut(layout.current, keys);

  const heights = useSharedValue<Record<string, number>>({});
  const order = useSharedValue(keys);
  const held = useSharedValue("");
  const y = useSharedValue(0);
  const drag = useMemo(() => ({ heights, order, held, y }), [heights, held, order, y]);
  const latest = useRef(keys);
  latest.current = keys;
  useLayoutEffect(() => {
    order.value = latest.current;
  }, [joined, order]);

  const drop = (key: string, to: number) => {
    const from = latest.current.indexOf(key);
    if (from >= 0 && from !== to) onMove(from, to);
  };

  return (
    <View style={{ gap }}>
      {layout.current.map((key) => {
        const index = keys.indexOf(key);
        return (
          <Row
            key={key}
            id={key}
            index={index}
            count={keys.length}
            layout={layout.current}
            gap={gap}
            drag={drag}
            onDrop={drop}
          >
            {(handle) => children(items[index]!, index, handle)}
          </Row>
        );
      })}
    </View>
  );
}

interface RowProps {
  id: string;
  index: number;
  count: number;
  /** The keys in the order of the layout. */
  layout: string[];
  gap: number;
  drag: Drag;
  onDrop: (key: string, to: number) => void;
  children: (handle: ReactNode) => ReactNode;
}

function Row({ id, index, count, layout, gap, drag, onDrop, children }: RowProps) {
  const { heights, order, held, y } = drag;
  const start = useSharedValue(0);
  const tick = () => haptic.selection();

  const pan = Gesture.Pan()
    .minDistance(3)
    .hitSlop(8)
    .onStart(() => {
      if (held.value) return;
      start.value = topOf(id, order.value, heights.value, gap);
      y.value = start.value - topOf(id, layout, heights.value, gap);
      held.value = id;
      runOnJS(tick)();
    })
    .onUpdate((e) => {
      if (held.value !== id) return;
      const all = order.value;
      const sizes = heights.value;
      // Not past the first or the last place
      let last = 0;
      for (let i = 0; i < all.length; i++) if (all[i] !== id) last += (sizes[all[i]!] || 0) + gap;
      const top = Math.max(0, Math.min(last, start.value + e.translationY));
      y.value = top - topOf(id, layout, sizes, gap);
      // Behind every row that it has passed by half
      const others = all.filter((key) => key !== id);
      let to = 0;
      let edge = 0;
      for (let i = 0; i < others.length; i++) {
        const step = (sizes[others[i]!] || 0) + gap;
        if (top > edge + step / 2) to = i + 1;
        edge += step;
      }
      if (to !== all.indexOf(id)) {
        others.splice(to, 0, id);
        order.value = others;
        runOnJS(tick)();
      }
    })
    .onFinalize(() => {
      if (held.value !== id) return;
      const to = order.value.indexOf(id);
      const rest = topOf(id, order.value, heights.value, gap) - topOf(id, layout, heights.value, gap);
      y.value = withTiming(rest, STEP, () => {
        held.value = "";
      });
      runOnJS(onDrop)(id, to);
    });

  const place = useAnimatedStyle(() => {
    if (held.value === id) return { transform: [{ translateY: y.value }, { scale: 1.02 }], zIndex: 10 };
    const shift = topOf(id, order.value, heights.value, gap) - topOf(id, layout, heights.value, gap);
    return { transform: [{ translateY: held.value ? withTiming(shift, STEP) : shift }, { scale: 1 }], zIndex: 0 };
  }, [gap, id, layout]);

  return (
    <Animated.View
      style={place}
      onLayout={(e) => {
        const { height } = e.nativeEvent.layout;
        heights.modify((all) => {
          "worklet";
          (all as Record<string, number>)[id] = height;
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
              if (target >= 0 && target < count) onDrop(id, target);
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
