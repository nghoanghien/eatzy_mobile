import React, { forwardRef, useRef } from "react";
import {
  Pressable as NativePressable,
  type GestureResponderEvent,
  type PressableProps as NativePressableProps,
  type StyleProp,
  type View,
  type ViewStyle,
} from "react-native";
import Animated, { Easing, useAnimatedStyle, useSharedValue, withSpring, withTiming } from "react-native-reanimated";

// Not registered with NativeWind: it would merge the classes into the animated style, and Reanimated then drops them.
// The class name goes on to the `Pressable` inside, which NativeWind knows.
const AnimatedPressable = Animated.createAnimatedComponent(NativePressable);

const PRESS_SCALE = /(?:^|\s)active:scale-(?:\[([\d.]+)\]|(\d+))(?=\s|$)/;
/** Tailwind's `transition-all`, which the web buttons have. */
const TRANSITION = { duration: 150, easing: Easing.bezier(0.4, 0, 0.2, 1) };

/**
 * React Native cancels a press when the finger moves outside the place where it measured the button. In a list that
 * has been scrolled that place can be out of date, and then the slightest movement cancelled every tap. So the area
 * is left open, and a tap counts as long as the finger is lifted close to where it came down.
 */
const ANYWHERE = { top: 10000, bottom: 10000, left: 10000, right: 10000 };
const TAP_REACH = 40;

type PressHandlers = Pick<NativePressableProps, "onPress" | "onPressIn">;

function useTap({ onPress, onPressIn }: PressHandlers): PressHandlers {
  const start = useRef<{ x: number; y: number } | null>(null);
  return {
    onPressIn: (e) => {
      start.current = { x: e.nativeEvent.pageX, y: e.nativeEvent.pageY };
      onPressIn?.(e);
    },
    onPress:
      onPress &&
      ((e) => {
        const from = start.current;
        start.current = null;
        // Screen readers press without touching
        const { pageX, pageY } = e.nativeEvent;
        if (from && Math.hypot(pageX - from.x, pageY - from.y) > TAP_REACH) return;
        onPress(e);
      }),
  };
}

export interface PressableProps extends Omit<NativePressableProps, "style" | "children"> {
  className?: string;
  style?: StyleProp<ViewStyle>;
  /** Spring instead of the short transition (web: framer-motion `whileTap`). */
  pressSpring?: { stiffness: number; damping: number };
  children?: React.ReactNode;
}

/**
 * `Pressable` whose `active:scale-*` class moves like it does on the web. NativeWind alone renders the component
 * again and jumps straight to the pressed size; here the UI thread animates it, even while JavaScript is busy.
 */
export const Pressable = forwardRef<View, PressableProps>(function Pressable(
  { className = "", onPress, onPressIn, ...props },
  ref,
) {
  const tap = useTap({ onPress, onPressIn });
  const match = PRESS_SCALE.exec(className);
  if (!match) {
    return <NativePressable ref={ref} className={className} pressRetentionOffset={ANYWHERE} {...props} {...tap} />;
  }
  const scale = match[1] ? Number(match[1]) : Number(match[2]) / 100;
  return (
    <ScalePressable
      ref={ref}
      className={className.replace(PRESS_SCALE, " ").trim()}
      scale={scale}
      pressRetentionOffset={ANYWHERE}
      {...props}
      {...tap}
    />
  );
});

const ScalePressable = forwardRef<View, PressableProps & { scale: number }>(function ScalePressable(
  { scale, pressSpring, style, onPressIn, onPressOut, ...props },
  ref,
) {
  const size = useSharedValue(1);
  const moveTo = (value: number) => {
    size.value = pressSpring ? withSpring(value, pressSpring) : withTiming(value, TRANSITION);
  };
  const pressed = useAnimatedStyle(() => ({ transform: [{ scale: size.value }] }));

  return (
    <AnimatedPressable
      ref={ref}
      {...props}
      style={[style, pressed]}
      onPressIn={(e: GestureResponderEvent) => {
        moveTo(scale);
        onPressIn?.(e);
      }}
      onPressOut={(e: GestureResponderEvent) => {
        moveTo(1);
        onPressOut?.(e);
      }}
    />
  );
});
