import React, { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import Animated, {
  Easing,
  FadeOut,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming,
} from "react-native-reanimated";
import { useQueryClient, type Query } from "@tanstack/react-query";
import Svg, { Circle, Defs, RadialGradient, Stop } from "react-native-svg";
import { nativeSplash } from "../../modules/backdrop-blur";
import { EASE_IN_OUT } from "../motion";
import { splashLeaves, whenCalm } from "./splashHold";

const VISIBLE_MS = 2500;
const BAR_WIDTH = 60;

interface SplashScreenProps {
  /** Said under the name. */
  tagline?: string;
  /** Of the screen, and of the letters on the badge. */
  color?: string;
  /** The second of the two soft lights. */
  glow?: string;
}

/** On Android the opening screen is there before React is, see `SplashView.kt`: this only says when the app is ready. */
function NativeSplash() {
  const queryClient = useQueryClient();
  useEffect(
    () =>
      whenCalm(
        () => {
          nativeSplash?.hide();
          splashLeaves();
        },
        () => queryClient.isFetching({ predicate: isFirstAnswer }) > 0,
      ),
    [queryClient],
  );
  return null;
}

/** Something on the page has nothing to show yet. What was kept from the last time is good enough to start with. */
const isFirstAnswer = (query: Query) => query.state.data === undefined && query.getObserversCount() > 0;

export const SplashScreen = nativeSplash ? NativeSplash : AnimatedSplash;

/** Opening screen, same timeline as the web `SplashScreen`. */
function AnimatedSplash({ tagline = "Discover Amazing Food", color = "#78C841", glow = "#B4E50D" }: SplashScreenProps) {
  const [isVisible, setIsVisible] = useState(true);
  const logo = useSharedValue(0);
  const title = useSharedValue(0);
  const bar = useSharedValue(0);
  const slide = useSharedValue(-1);

  useEffect(() => {
    logo.value = withTiming(1, { duration: 500, easing: Easing.out(Easing.quad) });
    title.value = withDelay(300, withTiming(1, { duration: 400, easing: Easing.out(Easing.cubic) }));
    bar.value = withDelay(500, withTiming(1, { duration: 800, easing: Easing.out(Easing.quad) }));
    slide.value = withRepeat(withTiming(1, { duration: 1500, easing: EASE_IN_OUT }), -1, false);
    const timer = setTimeout(() => {
      setIsVisible(false);
      splashLeaves();
    }, VISIBLE_MS);
    return () => clearTimeout(timer);
  }, [bar, logo, slide, title]);

  const logoStyle = useAnimatedStyle(() => ({ opacity: logo.value, transform: [{ scale: 0.8 + 0.2 * logo.value }] }));
  const titleStyle = useAnimatedStyle(() => ({
    opacity: title.value,
    transform: [{ translateY: 20 * (1 - title.value) }],
  }));
  const barStyle = useAnimatedStyle(() => ({ opacity: bar.value, width: BAR_WIDTH * bar.value }));
  const slideStyle = useAnimatedStyle(() => ({ transform: [{ translateX: BAR_WIDTH * slide.value }] }));

  if (!isVisible) return null;

  return (
    <Animated.View
      exiting={FadeOut.duration(600)}
      style={[StyleSheet.absoluteFill, { zIndex: 99999, elevation: 99999, backgroundColor: color }]}
      className="items-center justify-center overflow-hidden"
    >
      <Glow color="#FFFFFF" size={480} style={{ top: -150, right: -150 }} />
      <Glow color={glow} size={420} style={{ bottom: -150, left: -150 }} />

      <Animated.View className="items-center" style={logoStyle}>
        <View
          className="w-28 h-28 bg-white rounded-[28px] items-center justify-center mb-8"
          style={{ transform: [{ rotate: "3deg" }], boxShadow: "0 25px 50px rgba(0,0,0,0.25)" }}
        >
          <Text className="font-anton text-5xl tracking-tighter" style={{ color }}>
            EZ
          </Text>
        </View>
        <Animated.View className="items-center" style={titleStyle}>
          <Text className="text-4xl font-anton text-white tracking-wide mb-1">EATZY</Text>
          <Text className="text-white/80 text-sm font-medium tracking-widest uppercase">{tagline}</Text>
        </Animated.View>
      </Animated.View>

      <Animated.View className="absolute bottom-12 h-1.5 bg-white/20 rounded-full overflow-hidden" style={barStyle}>
        <Animated.View className="h-full bg-white rounded-full" style={[{ width: BAR_WIDTH }, slideStyle]} />
      </Animated.View>
    </Animated.View>
  );
}

/** Soft circle standing in for `blur-3xl` at 4% opacity. */
function Glow({ color, size, style }: { color: string; size: number; style: object }) {
  return (
    <Svg width={size} height={size} style={[{ position: "absolute" }, style]}>
      <Defs>
        <RadialGradient id={`glow-${size}`} cx="50%" cy="50%" r="50%">
          <Stop offset="0.4" stopColor={color} stopOpacity={0.06} />
          <Stop offset="1" stopColor={color} stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Circle cx={size / 2} cy={size / 2} r={size / 2} fill={`url(#glow-${size})`} />
    </Svg>
  );
}
