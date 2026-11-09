import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Animated, Easing, PanResponder, Pressable, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import * as Haptics from "expo-haptics";
import Svg, { Path } from "react-native-svg";
import type { ToastItem } from "./toast-store";
import { IslandToastBody } from "./IslandToastBody";
import { ToastGlyph, resolveTone } from "./toast-theme";

const FILL = "#1A1A1A";
const HEADER_HEIGHT = 40;
/** The web rounds by 16 and then runs an SVG "gooey" filter over it. These are the corners that come out of it. */
const RADIUS = 21;
const FILLET = 16;
/** The body never opens to less than this. */
const MIN_BODY = HEADER_HEIGHT * 1.25;
/** How much further than its own height the spring may throw the body. */
const OVERSHOOT = 40;

/** Timings of the web library, with the durations that the web app sets on it. */
const EXPAND_DELAY = 150;
const COLLAPSE_BEFORE_EXIT = 2000;
const SWAP_MS = 200;
const EXIT_MS = 600;
const DURATION = 700;
const ENTER_MS = DURATION * 0.66;
const SWIPE_MAX = 20;
const SWIPE_DISMISS = 30;
/** framer-motion `bounce: 0.25, duration: 0.6`, and the same without bounce for closing. */
const OPEN_SPRING = { stiffness: 244, damping: 23.4, mass: 1 };
const CLOSE_SPRING = { stiffness: 237, damping: 30.8, mass: 1 };

/** The `linear(...)` curve of the web app: [time %, value]. */
const CURVE = [
  [0, 0], [1.4, 0.016], [2.8, 0.063], [4.3, 0.138], [5.9, 0.239], [7.7, 0.36], [9.5, 0.495], [11.6, 0.64],
  [13.8, 0.778], [16.2, 0.9], [19, 0.998], [22, 1.066], [25.3, 1.107], [29.1, 1.121], [33.3, 1.111], [38.2, 1.082],
  [44.1, 1.043], [51.5, 1.009], [61.2, 0.99], [74.9, 0.993], [100, 1],
] as const; // prettier-ignore
const springEasing = (t: number) => {
  const time = t * 100;
  const next = CURVE.findIndex(([at]) => at >= time);
  if (next <= 0) return next === 0 ? 0 : 1;
  const [t0, v0] = CURVE[next - 1];
  const [t1, v1] = CURVE[next];
  return v0 + ((v1 - v0) * (time - t0)) / (t1 - t0);
};
const EASE = Easing.bezier(0.25, 0.1, 0.25, 1);
/** Waits for a third of the time first. Not `delay`: that is a timer in JavaScript, late while a page is loading. */
const HELD_EASE = (t: number) => (t <= 1 / 3 ? 0 : EASE((t - 1 / 3) * 1.5));

const capitalise = (s: string) => s.replace(/(^|\s)(\S)/g, (_, space: string, c: string) => space + c.toUpperCase());
/** What the island shows: it folds before other content takes over. */
const contentKey = (toast: ToastItem) => `${toast.type}-${toast.title}-${toast.createdAt}`;

interface IslandToastProps {
  toast: ToastItem;
  onDismiss: (id: string) => void;
}

/**
 * Native version of the web's `sileo` toast: a black pill with a coloured title that opens into a rounded card.
 * Tap to open or close it, swipe to dismiss. Only moves and fades layers that are drawn once, on the native driver,
 * so that it stays smooth while the page behind it loads.
 */
export function IslandToast({ toast, onDismiss }: IslandToastProps) {
  const { width: screenWidth } = useWindowDimensions();
  const width = Math.min(350, screenWidth - 10);
  const { id, dismissible = true } = toast;

  const [view, setView] = useState(toast);
  const [bodyHeight, setBodyHeight] = useState(0);
  const [pillWidth, setPillWidth] = useState(0);
  const [isExiting, setIsExiting] = useState(false);
  const isOpen = useRef(false);
  const exitTimer = useRef<ReturnType<typeof setTimeout>>();

  const enter = useRef(new Animated.Value(0)).current;
  const body = useRef(new Animated.Value(0)).current;
  const header = useRef(new Animated.Value(0)).current;
  const content = useRef(new Animated.Value(0)).current;
  const drag = useRef(new Animated.Value(0)).current;

  const morphTo = useCallback(
    (open: boolean) => {
      if (isOpen.current === open) return;
      isOpen.current = open;
      const toValue = open ? 1 : 0;
      Animated.parallel([
        Animated.spring(body, { toValue, ...(open ? OPEN_SPRING : CLOSE_SPRING), useNativeDriver: true }),
        Animated.timing(header, { toValue, duration: DURATION, easing: springEasing, useNativeDriver: true }),
        Animated.timing(content, {
          toValue,
          duration: DURATION * (open ? 0.9 : 0.12),
          easing: HELD_EASE,
          useNativeDriver: true,
        }),
      ]).start();
    },
    [body, header, content],
  );

  const leave = useCallback(() => {
    setIsExiting(true);
    morphTo(false);
    Animated.timing(enter, { toValue: 0, duration: ENTER_MS, easing: springEasing, useNativeDriver: true }).start();
    clearTimeout(exitTimer.current);
    exitTimer.current = setTimeout(() => onDismiss(id), EXIT_MS);
  }, [enter, id, morphTo, onDismiss]);

  const appear = useCallback(() => {
    Animated.timing(enter, { toValue: 1, duration: ENTER_MS, easing: springEasing, useNativeDriver: true }).start();
  }, [enter]);

  useEffect(() => {
    appear();
    return () => clearTimeout(exitTimer.current);
  }, [appear]);

  // New content (a promise that ended): fold first, then change the title
  useEffect(() => {
    if (view === toast) return;
    if (isExiting) {
      // Called for again on its way out
      clearTimeout(exitTimer.current);
      setIsExiting(false);
      setView(toast);
      appear();
      return;
    }
    if (contentKey(view) === contentKey(toast) || !isOpen.current) {
      setView(toast);
      return;
    }
    morphTo(false);
    const timer = setTimeout(() => setView(toast), SWAP_MS);
    return () => clearTimeout(timer);
  }, [toast, view, morphTo, isExiting, appear]);

  const { type, title, duration = 6000 } = view;
  const tone = resolveTone(type);
  const hasBody = Boolean(view.description?.trim() || view.actionType);
  const canOpen = hasBody && type !== "loading" && bodyHeight > 0 && !isExiting;
  const shownKey = contentKey(view);

  useEffect(() => {
    if (!canOpen) return;
    const openTimer = setTimeout(() => morphTo(true), EXPAND_DELAY);
    const foldTimer =
      duration === Infinity
        ? undefined
        : setTimeout(() => morphTo(false), Math.max(1500, duration - COLLAPSE_BEFORE_EXIT));
    return () => {
      clearTimeout(openTimer);
      clearTimeout(foldTimer);
    };
  }, [canOpen, duration, shownKey, morphTo]);

  useEffect(() => {
    if (duration === Infinity || isExiting) return;
    const timer = setTimeout(leave, duration);
    return () => clearTimeout(timer);
  }, [duration, isExiting, leave, shownKey]);

  useEffect(() => {
    if (type === "loading") return;
    const kind =
      type === "error"
        ? Haptics.NotificationFeedbackType.Error
        : type === "warning"
          ? Haptics.NotificationFeedbackType.Warning
          : Haptics.NotificationFeedbackType.Success;
    void Haptics.notificationAsync(kind).catch(() => undefined);
  }, [shownKey, type]);

  const pan = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, g) => dismissible && Math.abs(g.dy) > 6,
        onPanResponderMove: (_, g) => drag.setValue(Math.max(-SWIPE_MAX, Math.min(SWIPE_MAX, g.dy))),
        onPanResponderEnd: (_, g) => {
          Animated.timing(drag, {
            toValue: 0,
            duration: ENTER_MS,
            easing: springEasing,
            useNativeDriver: true,
          }).start();
          if (Math.abs(g.dy) > SWIPE_DISMISS) leave();
        },
      }),
    [dismissible, drag, leave],
  );

  const fullBody = Math.max(MIN_BODY, bodyHeight);
  const rootStyle = {
    opacity: enter.interpolate({ inputRange: [0, 1], outputRange: [0, 1], extrapolate: "clamp" as const }),
    transform: [
      { translateY: Animated.add(drag, enter.interpolate({ inputRange: [0, 1], outputRange: [-6, 0] })) },
      { scale: enter.interpolate({ inputRange: [0, 1], outputRange: [0.95, 1] }) },
    ],
  };
  const neck = body.interpolate({ inputRange: [0, 0.06, 0.3], outputRange: [0, 0, 1], extrapolate: "clamp" });
  const fillet = { opacity: neck, transform: [{ scale: neck }] };
  const hasFillets = pillWidth > 0 && pillWidth + FILLET * 2 < width - RADIUS;

  return (
    <Animated.View {...pan.panHandlers} style={[styles.root, { width }, rootStyle]}>
      <Pressable onPress={() => canOpen && morphTo(!isOpen.current)} style={styles.press}>
        <View style={styles.header} onLayout={(e) => setPillWidth(e.nativeEvent.layout.width)}>
          <View style={styles.pill} />
          {hasBody && (
            <>
              <Animated.View style={[styles.neck, { opacity: neck }]} />
              {hasFillets && (
                <>
                  <Animated.View style={[styles.fillet, { left: -FILLET, transformOrigin: "bottom right" }, fillet]}>
                    <Svg width={FILLET} height={FILLET}>
                      <Path d={`M${FILLET} 0V${FILLET}H0A${FILLET} ${FILLET} 0 0 0 ${FILLET} 0Z`} fill={FILL} />
                    </Svg>
                  </Animated.View>
                  <Animated.View style={[styles.fillet, { right: -FILLET, transformOrigin: "bottom left" }, fillet]}>
                    <Svg width={FILLET} height={FILLET}>
                      <Path d={`M0 0V${FILLET}H${FILLET}A${FILLET} ${FILLET} 0 0 1 0 0Z`} fill={FILL} />
                    </Svg>
                  </Animated.View>
                </>
              )}
            </>
          )}
          <Animated.View
            style={[
              styles.headerContent,
              {
                transform: [
                  { translateY: header.interpolate({ inputRange: [0, 1], outputRange: [0, 3] }) },
                  { scale: header.interpolate({ inputRange: [0, 1], outputRange: [1, 0.9] }) },
                ],
              },
            ]}
          >
            <HeaderLine key={`${type}-${title}`} toast={view} tone={tone} />
          </Animated.View>
        </View>

        {hasBody && (
          <View pointerEvents="box-none" style={[styles.clip, { width, height: fullBody + OVERSHOOT }]}>
            <Animated.View
              style={[
                styles.body,
                {
                  height: fullBody + OVERSHOOT,
                  transform: [
                    {
                      translateY: body.interpolate({
                        inputRange: [0, 1],
                        outputRange: [-fullBody - OVERSHOOT, -OVERSHOOT],
                      }),
                    },
                  ],
                },
              ]}
            />
            <Animated.View
              style={[styles.bodyContent, { width, opacity: content }]}
              onLayout={(e) => setBodyHeight(e.nativeEvent.layout.height)}
            >
              <IslandToastBody toast={view} onDismiss={leave} />
            </Animated.View>
          </View>
        )}
      </Pressable>
    </Animated.View>
  );
}

/** Fades in whenever the title changes (web: `sileo-header-enter`). */
function HeaderLine({ toast, tone }: { toast: ToastItem; tone: string }) {
  const opacity = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(opacity, { toValue: 1, duration: DURATION, easing: springEasing, useNativeDriver: true }).start();
  }, [opacity]);
  return (
    <Animated.View style={[styles.line, { opacity }]}>
      <View style={[styles.badge, { backgroundColor: `${tone}33` }]}>
        <ToastGlyph toast={toast} size={16} color={tone} />
      </View>
      <Text numberOfLines={1} className="text-sm font-bold flex-shrink" style={{ color: tone, lineHeight: 16 }}>
        {capitalise(toast.title)}
      </Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: { alignItems: "center" },
  press: { alignItems: "center" },
  header: { height: HEADER_HEIGHT, maxWidth: "100%", zIndex: 1 },
  pill: { ...StyleSheet.absoluteFillObject, borderRadius: RADIUS, backgroundColor: FILL },
  // Squares off the lower half of the pill where the body joins it
  neck: { position: "absolute", left: 0, right: 0, top: HEADER_HEIGHT / 2, bottom: -1, backgroundColor: FILL },
  // 8px padding on both sides and the 10px that the web adds to the measured width
  headerContent: { height: HEADER_HEIGHT, justifyContent: "center", paddingHorizontal: 8 },
  line: { flexDirection: "row", alignItems: "center", gap: 8, paddingRight: 10 },
  badge: { width: 24, height: 24, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  fillet: { position: "absolute", top: HEADER_HEIGHT - FILLET, width: FILLET, height: FILLET },
  clip: { borderTopLeftRadius: RADIUS, borderTopRightRadius: RADIUS, overflow: "hidden" },
  body: { position: "absolute", top: 0, left: 0, right: 0, borderRadius: RADIUS, backgroundColor: FILL },
  bodyContent: { position: "absolute", top: 0, left: 0, paddingVertical: 12, paddingHorizontal: 16 },
});
