import React, { forwardRef, useRef, useState } from "react";
import {
  Animated,
  Easing,
  Pressable as NativePressable,
  type GestureResponderEvent,
  type PressableProps as NativePressableProps,
  type StyleProp,
  type View,
  type ViewStyle,
} from "react-native";
import { playUiSound, type UiSoundName } from "../utils/uiSound";

// Not registered with NativeWind: it would merge the classes into the animated style, which then stops moving.
// The class name goes on to the `Pressable` inside, which NativeWind knows.
const AnimatedPressable = Animated.createAnimatedComponent(NativePressable);

const PRESS_SCALE = /(?:^|\s)active:scale-(?:\[([\d.]+)\]|(\d+))(?=\s|$)/;
/** Tailwind's `transition-all`, which the web buttons have. */
const TRANSITION_MS = 150;
const TRANSITION = Easing.bezier(0.4, 0, 0.2, 1);
/** A quick tap still gets this far into the press before it comes back: on glass it is over within a few frames. */
const MIN_PRESS_MS = 90;

/**
 * React Native cancels a press when the finger moves outside the place where it measured the button. In a list that
 * has been scrolled that place can be out of date, and then the slightest movement cancelled every tap. So the area
 * is left open, and a tap counts as long as the finger is lifted close to where it came down.
 */
const ANYWHERE = { top: 10000, bottom: 10000, left: 10000, right: 10000 };
const TAP_REACH = 40;

type PressHandlers = Pick<NativePressableProps, "onPress" | "onPressIn">;

function useTap({ onPress, onPressIn }: PressHandlers, sound?: UiSoundName): PressHandlers {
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
        if (sound) playUiSound(sound);
        onPress(e);
      }),
  };
}

export interface PressableProps extends Omit<NativePressableProps, "style" | "children"> {
  className?: string;
  style?: StyleProp<ViewStyle>;
  /** Spring instead of the short transition (web: framer-motion `whileTap`). */
  pressSpring?: { stiffness: number; damping: number };
  /** Heard with the tap, in apps that have sounds. */
  sound?: UiSoundName;
  children?: React.ReactNode;
}

/**
 * `Pressable` whose `active:scale-*` class moves like it does on the web. NativeWind alone renders the component
 * again and jumps straight to the pressed size; here the native driver moves it, even while JavaScript is busy.
 */
export const Pressable = forwardRef<View, PressableProps>(function Pressable(
  { className = "", sound, onPress, onPressIn, ...props },
  ref,
) {
  const tap = useTap({ onPress, onPressIn }, sound);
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

/**
 * The press and its return are two values that are subtracted from each other. So the return can be handed over whole
 * at the moment the finger lifts, waiting time included, and nothing depends on a timer in JavaScript any more: that
 * one came late whenever the tap opened something, and left the button stuck in its pressed size.
 */
function usePressMotion(scale: number, pressSpring: PressableProps["pressSpring"]) {
  const [down] = useState(() => new Animated.Value(0));
  const [up] = useState(() => new Animated.Value(0));
  const [size] = useState(() =>
    Animated.subtract(down, up).interpolate({ inputRange: [0, 1], outputRange: [1, scale] }),
  );
  const pressedAt = useRef<number | null>(null);
  const wasPressed = useRef(false);

  const press = () => {
    pressedAt.current = Date.now();
    // Not the first time: before the native driver has them, each of these writes the button to the screen again
    if (wasPressed.current) {
      down.setValue(0);
      up.setValue(0);
    }
    wasPressed.current = true;
    (pressSpring
      ? Animated.spring(down, { toValue: 1, ...pressSpring, mass: 1, useNativeDriver: true })
      : Animated.timing(down, { toValue: 1, duration: TRANSITION_MS, easing: TRANSITION, useNativeDriver: true })
    ).start();
  };

  const release = () => {
    if (pressedAt.current === null) return;
    const wait = Math.max(0, MIN_PRESS_MS - (Date.now() - pressedAt.current));
    pressedAt.current = null;
    if (pressSpring) {
      Animated.spring(up, { toValue: 1, ...pressSpring, mass: 1, useNativeDriver: true }).start();
      return;
    }
    const duration = wait + TRANSITION_MS;
    const held = wait / duration;
    Animated.timing(up, {
      toValue: 1,
      duration,
      easing: (t) => (t <= held ? 0 : TRANSITION((t - held) / (1 - held))),
      useNativeDriver: true,
    }).start();
  };

  return { size, press, release };
}

const ScalePressable = forwardRef<View, PressableProps & { scale: number }>(function ScalePressable(
  { scale, pressSpring, style, onPress, onPressIn, onPressOut, ...props },
  ref,
) {
  const { size, press, release } = usePressMotion(scale, pressSpring);

  return (
    <AnimatedPressable
      ref={ref}
      {...props}
      style={[style, { transform: [{ scale: size }] }]}
      onPressIn={(e: GestureResponderEvent) => {
        press();
        onPressIn?.(e);
      }}
      onPressOut={(e: GestureResponderEvent) => {
        release();
        onPressOut?.(e);
      }}
      onPress={
        onPress &&
        ((e: GestureResponderEvent) => {
          release();
          // React Native empties the event for the next one as soon as this returns
          e.persist();
          // The next frame: the animation is only sent off once JavaScript pauses, and `onPress` may render for long
          requestAnimationFrame(() => onPress(e));
        })
      }
    />
  );
});
