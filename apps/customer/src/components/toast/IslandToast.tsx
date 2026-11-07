import React, { useEffect, useRef, useState } from "react";
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import * as Haptics from "expo-haptics";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  Extrapolation,
  FadeOutUp,
  interpolate,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import Svg, { Path } from "react-native-svg";
import type { ToastItem } from "./toast-store";
import { IslandToastBody } from "./IslandToastBody";
import { ToastGlyph, resolveTone } from "./toast-theme";

const FILL = "#1A1A1A";
const HEADER_HEIGHT = 40;
const RADIUS = 16;
/** Concave corner that melts the pill into the body (the web gets it from an SVG "gooey" filter). */
const FILLET = 14;
/** The pill shows alone for a moment, then the body drops out of it. */
const EXPAND_DELAY = 150;
/** The body folds back into the pill this long before the toast leaves. */
const COLLAPSE_BEFORE_EXIT = 2000;
const MORPH = { duration: 700, dampingRatio: 0.65 } as const;

const capitalise = (s: string) => s.replace(/(^|\s)(\S)/g, (_, space: string, c: string) => space + c.toUpperCase());

interface IslandToastProps {
  toast: ToastItem;
  onDismiss: (id: string) => void;
}

/**
 * Native version of the web's `sileo` toast: a black pill with a coloured title that opens into a
 * rounded card. Tap to open or close it, swipe up to dismiss.
 */
export function IslandToast({ toast, onDismiss }: IslandToastProps) {
  const { id, type, title, duration = 6000, dismissible = true } = toast;
  const { width: screenWidth } = useWindowDimensions();
  const width = Math.min(350, screenWidth - 10);
  const tone = resolveTone(type);
  const hasBody = Boolean(toast.description?.trim() || toast.actionType);

  const [bodyHeight, setBodyHeight] = useState(0);
  const [pillWidth, setPillWidth] = useState(0);
  const isOpen = useRef(false);
  const open = useSharedValue(0);
  const enter = useSharedValue(0);
  const dragY = useSharedValue(0);

  const morphTo = (value: 0 | 1) => {
    isOpen.current = value === 1;
    open.value = withSpring(value, MORPH);
  };

  useEffect(() => {
    enter.value = withSpring(1, { duration: 460, dampingRatio: 0.7 });
  }, [enter]);

  // Open once the body has been measured, fold before leaving
  const canOpen = hasBody && bodyHeight > 0;
  useEffect(() => {
    if (!canOpen) return;
    const openTimer = setTimeout(() => morphTo(1), EXPAND_DELAY);
    const foldTimer =
      duration === Infinity ? undefined : setTimeout(() => morphTo(0), Math.max(1500, duration - COLLAPSE_BEFORE_EXIT));
    return () => {
      clearTimeout(openTimer);
      clearTimeout(foldTimer);
    };
  }, [canOpen, duration, toast.createdAt]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (duration === Infinity) return;
    const timer = setTimeout(() => onDismiss(id), duration);
    return () => clearTimeout(timer);
  }, [id, duration, onDismiss, toast.createdAt]);

  useEffect(() => {
    if (type === "loading") return;
    const kind =
      type === "error"
        ? Haptics.NotificationFeedbackType.Error
        : type === "warning"
          ? Haptics.NotificationFeedbackType.Warning
          : Haptics.NotificationFeedbackType.Success;
    void Haptics.notificationAsync(kind).catch(() => undefined);
  }, [id, type]);

  const pan = Gesture.Pan()
    .enabled(dismissible)
    .activeOffsetY([-8, 8])
    .onUpdate((e) => {
      dragY.value = Math.min(0, e.translationY);
    })
    .onEnd((e) => {
      if (e.translationY < -28 || e.velocityY < -500) {
        dragY.value = withTiming(-160, { duration: 200 });
        runOnJS(onDismiss)(id);
      } else {
        dragY.value = withSpring(0, { damping: 18 });
      }
    });

  const rootStyle = useAnimatedStyle(() => ({
    opacity: Math.min(1, enter.value),
    transform: [{ translateY: dragY.value - 6 * (1 - enter.value) }, { scale: 0.95 + 0.05 * enter.value }],
  }));
  const pillStyle = useAnimatedStyle(() => ({ height: HEADER_HEIGHT + 24 * Math.min(1, Math.max(0, open.value)) }));
  const headerStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: 3 * open.value }, { scale: 1 - 0.1 * open.value }],
  }));
  const bodyStyle = useAnimatedStyle(() => ({
    height: bodyHeight * Math.max(0, open.value),
    opacity: interpolate(open.value, [0, 0.12], [0, 1], Extrapolation.CLAMP),
  }));
  const contentStyle = useAnimatedStyle(() => ({
    opacity: interpolate(open.value, [0.3, 0.9], [0, 1], Extrapolation.CLAMP),
  }));
  const filletStyle = useAnimatedStyle(() => ({
    transform: [{ scale: interpolate(open.value, [0.1, 0.8], [0, 1], Extrapolation.CLAMP) }],
  }));

  const showFillets = hasBody && pillWidth > 0 && pillWidth + FILLET * 2 < width - RADIUS;

  return (
    <GestureDetector gesture={pan}>
      <Animated.View exiting={FadeOutUp.duration(300)}>
      <Animated.View style={[styles.root, { width }, rootStyle]}>
        <Pressable onPress={() => canOpen && morphTo(isOpen.current ? 0 : 1)} style={styles.press}>
          <View style={styles.header} onLayout={(e) => setPillWidth(e.nativeEvent.layout.width)}>
            <Animated.View style={[styles.pill, pillStyle]} />
            <Animated.View style={[styles.headerContent, headerStyle]}>
              <View style={[styles.badge, { backgroundColor: `${tone}33` }]}>
                <ToastGlyph toast={toast} size={16} color={tone} />
              </View>
              <Text numberOfLines={1} className="text-sm font-bold flex-shrink" style={{ color: tone, lineHeight: 16 }}>
                {capitalise(title)}
              </Text>
            </Animated.View>
            {showFillets && (
              <>
                <Animated.View style={[styles.fillet, { left: -FILLET, transformOrigin: "bottom right" }, filletStyle]}>
                  <Svg width={FILLET} height={FILLET}>
                    <Path d={`M${FILLET} 0V${FILLET}H0A${FILLET} ${FILLET} 0 0 0 ${FILLET} 0Z`} fill={FILL} />
                  </Svg>
                </Animated.View>
                <Animated.View style={[styles.fillet, { right: -FILLET, transformOrigin: "bottom left" }, filletStyle]}>
                  <Svg width={FILLET} height={FILLET}>
                    <Path d={`M0 0V${FILLET}H${FILLET}A${FILLET} ${FILLET} 0 0 1 0 0Z`} fill={FILL} />
                  </Svg>
                </Animated.View>
              </>
            )}
          </View>

          {hasBody && (
            <Animated.View style={[styles.body, { width }, bodyStyle]}>
              <Animated.View
                style={[styles.bodyContent, { width }, contentStyle]}
                onLayout={(e) => setBodyHeight(e.nativeEvent.layout.height)}
              >
                <IslandToastBody toast={toast} onDismiss={() => onDismiss(id)} />
              </Animated.View>
            </Animated.View>
          )}
        </Pressable>
      </Animated.View>
      </Animated.View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  root: { alignItems: "center" },
  press: { alignItems: "center" },
  header: { height: HEADER_HEIGHT, maxWidth: "100%" },
  pill: { position: "absolute", top: 0, left: 0, right: 0, borderRadius: RADIUS, backgroundColor: FILL },
  headerContent: { height: HEADER_HEIGHT, flexDirection: "row", alignItems: "center", gap: 8, padding: 8, paddingRight: 12 },
  badge: { width: 24, height: 24, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  fillet: { position: "absolute", top: HEADER_HEIGHT - FILLET, width: FILLET, height: FILLET },
  body: { borderRadius: RADIUS, backgroundColor: FILL, overflow: "hidden" },
  bodyContent: { position: "absolute", top: 0, left: 0, paddingVertical: 12, paddingHorizontal: 16 },
});
