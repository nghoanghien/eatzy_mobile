import React, { createContext, useContext, useRef, type RefObject } from "react";
import { useWindowDimensions, View, type StyleProp, type ViewStyle } from "react-native";
import Animated, {
  interpolate,
  useAnimatedReaction,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";
import { EASE_IN_OUT } from "../motion";
import { RevealTrigger } from "../../modules/backdrop-blur";

/** The full screen list that contains the `Reveal`s, where `REVEAL_NEEDS_LIST`: its scroll offset and the view around it. */
export const RevealScrollContext = createContext<{ scrollY: SharedValue<number>; frame: RefObject<View> } | null>(null);

interface RevealProps {
  /** Starting offset / scale (web `initial`). */
  x?: number;
  y?: number;
  scale?: number;
  delay?: number;
  /** Omit it to get framer-motion's default: a spring for the movement and a short fade. */
  duration?: number;
  /** How far (dp) it must be inside the screen before it plays (web `viewport.margin`). */
  margin?: number;
  className?: string;
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
}

/** Android finds out by itself what is in sight. */
export const REVEAL_NEEDS_LIST = !RevealTrigger;

/** Web `whileInView` + `viewport={{ once: true }}`, decided and played on the UI thread. */
export function Reveal({ x = 0, y = 0, scale = 1, delay = 0, duration = 0, margin = 0, ...props }: RevealProps) {
  if (!RevealTrigger)
    return <AnimatedReveal {...{ x, y, scale, delay, margin }} duration={duration || undefined} {...props} />;
  return (
    <View collapsable={false} className={props.className} style={props.style}>
      {props.children}
      <RevealTrigger fromX={x} fromY={y} fromScale={scale} delay={delay} duration={duration} margin={margin} />
    </View>
  );
}

function AnimatedReveal({
  x = 0,
  y = 0,
  scale = 1,
  delay = 0,
  duration,
  margin = 0,
  className,
  style,
  children,
}: RevealProps) {
  const list = useContext(RevealScrollContext);
  const scrollY = list?.scrollY;
  const { height } = useWindowDimensions();
  const ref = useRef<View>(null);
  const top = useSharedValue<number | null>(null);
  const isShown = useSharedValue(false);
  const fade = useSharedValue(0);
  const move = useSharedValue(0);

  const measure = () => {
    if (top.value !== null) return;
    ref.current?.measureInWindow((_x, windowY) => {
      const setTop = (frameY: number) => {
        top.value = windowY - frameY + (scrollY?.value ?? 0);
      };
      // The page may still be sliding in, so where the list is on the screen says nothing yet
      if (list?.frame.current) list.frame.current.measureInWindow((_frameX, frameY) => setTop(frameY));
      else setTop(0);
    });
  };

  useAnimatedReaction(
    () => top.value !== null && top.value - (scrollY?.value ?? 0) < height - margin,
    (isInView) => {
      if (!isInView || isShown.value) return;
      isShown.value = true;
      const timing = { duration: duration ?? 300, easing: EASE_IN_OUT };
      fade.value = withDelay(delay, withTiming(1, timing));
      move.value = withDelay(delay, duration ? withTiming(1, timing) : withSpring(1, { stiffness: 500, damping: 25 }));
    },
    [height, margin, delay, duration],
  );

  const animated = useAnimatedStyle(() => ({
    opacity: fade.value,
    transform: [
      { translateX: interpolate(move.value, [0, 1], [x, 0]) },
      { translateY: interpolate(move.value, [0, 1], [y, 0]) },
      { scale: interpolate(move.value, [0, 1], [scale, 1]) },
    ],
  }));

  return (
    <Animated.View ref={ref} onLayout={measure} className={className} style={[style, animated]}>
      {children}
    </Animated.View>
  );
}
