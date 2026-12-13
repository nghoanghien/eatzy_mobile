import React, { useEffect, useRef, useState, type ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { EASE_WEB } from "../motion";

/** Long enough for the shapes to be seen as such, and not as a flicker. */
const SHAPES_MS = 220;
const MOVE = { duration: 260, easing: EASE_WEB };
const FAR = 24;
/** The shapes go while the cards below them come. */
const LEAVE_MS = 380;

interface PanesProps<T extends string> {
  /** The part that is open. */
  value: T;
  /** 1 when it lies to the right of the one before, else -1. */
  direction: number;
  /** Shapes of the part that is open, light enough to be there right after the tap. */
  waiting: ReactNode;
  children: (id: T) => ReactNode;
}

/**
 * The parts of a page below its tabs. A part that was never open answers the tap with its shapes and is built behind
 * them. From then on it stays, and is there at once.
 */
export function Panes<T extends string>({ value, direction, waiting, children }: PanesProps<T>) {
  const [built, setBuilt] = useState<readonly T[]>([value]);
  const [leaving, setLeaving] = useState<T | null>(null);
  const isBuilt = built.includes(value);
  useEffect(() => {
    if (isBuilt) return;
    // Not as a transition: that gives way to every frame of the shapes, and takes three times as long
    const timer = setTimeout(() => {
      setBuilt((all) => [...all, value]);
      setLeaving(value);
    }, SHAPES_MS);
    return () => clearTimeout(timer);
  }, [isBuilt, value]);
  useEffect(() => {
    if (leaving === null) return;
    const timer = setTimeout(() => setLeaving(null), LEAVE_MS);
    return () => clearTimeout(timer);
  }, [leaving]);

  // Those that cannot be seen keep what they had: nobody waits for them to be drawn again
  const kept = useRef(new Map<T, ReactNode>());
  if (isBuilt) kept.current.set(value, children(value));
  return (
    <View>
      {built.map((id) => (
        <Pane key={id} isOpen={id === value} direction={direction}>
          {kept.current.get(id)}
        </Pane>
      ))}
      {isBuilt && leaving !== value ? null : (
        <Shapes key={value} isLeaving={isBuilt}>
          {waiting}
        </Shapes>
      )}
    </View>
  );
}

function Shapes({ isLeaving, children }: { isLeaving: boolean; children: ReactNode }) {
  const shown = useSharedValue(1);
  useEffect(() => {
    if (isLeaving) shown.value = withTiming(0, { duration: LEAVE_MS });
  }, [isLeaving, shown]);
  const style = useAnimatedStyle(() => ({ opacity: shown.value }));
  return (
    <Animated.View pointerEvents="none" style={[isLeaving ? styles.above : null, style]}>
      {children}
    </Animated.View>
  );
}

/** One that has just been built is there already, below its shapes. One that comes back slides in. */
function Pane({ isOpen, direction, children }: { isOpen: boolean; direction: number; children: ReactNode }) {
  const shown = useSharedValue(1);
  useEffect(() => {
    shown.value = isOpen ? withTiming(1, MOVE) : 0;
  }, [isOpen, shown]);
  const style = useAnimatedStyle(
    () => ({ opacity: shown.value, transform: [{ translateX: (1 - shown.value) * FAR * direction }] }),
    [direction],
  );
  return <Animated.View style={[{ display: isOpen ? "flex" : "none" }, style]}>{children}</Animated.View>;
}

const styles = StyleSheet.create({ above: { position: "absolute", top: 0, left: 0, right: 0 } });
