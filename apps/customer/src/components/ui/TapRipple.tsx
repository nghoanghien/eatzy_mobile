import React, { useRef, useState } from "react";
import { StyleSheet, View, type GestureResponderEvent, type StyleProp, type ViewStyle } from "react-native";
import { Pressable } from "@repo/ui";
import Animated, { interpolate, runOnJS, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import Svg, { Circle, Defs, RadialGradient, Stop } from "react-native-svg";
import { EASE_WEB } from "@/shared/motion";

/** Drawn small and scaled up, so that a tall card does not need a full-size bitmap. */
const SIZE = 160;

interface TapRippleProps {
  onPress: () => void;
  className?: string;
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
}

/** Pressable with the web's `TapRippleOverlay`: a green glow that spreads from the finger. */
export function TapRipple({ onPress, className, style, children }: TapRippleProps) {
  const ref = useRef<View>(null);
  const [ripple, setRipple] = useState<{ x: number; y: number; scale: number } | null>(null);
  const progress = useSharedValue(0);

  const handlePress = (e: GestureResponderEvent) => {
    const { pageX, pageY } = e.nativeEvent;
    ref.current?.measure((_x, _y, width, height, left, top) => {
      setRipple({ x: pageX - left, y: pageY - top, scale: (Math.max(width, height) * 1.4) / SIZE });
      progress.value = 0;
      progress.value = withTiming(1, { duration: 700, easing: EASE_WEB }, (finished) => {
        if (finished) runOnJS(setRipple)(null);
      });
    });
    onPress();
  };

  const target = ripple?.scale ?? 0;
  const animated = useAnimatedStyle(
    () => ({
      opacity: interpolate(progress.value, [0, 1], [0.28, 0]),
      transform: [{ scale: Math.max(0.001, progress.value * target) }],
    }),
    [target]
  );

  return (
    <Pressable ref={ref} onPress={handlePress} className={className} style={style}>
      {children}
      {ripple && (
        <View pointerEvents="none" style={[StyleSheet.absoluteFill, { overflow: "hidden" }]}>
          <Animated.View style={[{ position: "absolute", width: SIZE, height: SIZE, left: ripple.x - SIZE / 2, top: ripple.y - SIZE / 2 }, animated]}>
            <Svg width={SIZE} height={SIZE}>
              <Defs>
                <RadialGradient id="ripple" cx="50%" cy="50%" r="50%">
                  <Stop offset="0" stopColor="#78C841" stopOpacity={1} />
                  <Stop offset="0.3" stopColor="#78C841" stopOpacity={0.3} />
                  <Stop offset="0.7" stopColor="#78C841" stopOpacity={0} />
                </RadialGradient>
              </Defs>
              <Circle cx={SIZE / 2} cy={SIZE / 2} r={SIZE / 2} fill="url(#ripple)" />
            </Svg>
          </Animated.View>
        </View>
      )}
    </Pressable>
  );
}
