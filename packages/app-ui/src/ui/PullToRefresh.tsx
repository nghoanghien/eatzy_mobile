import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Platform,
  RefreshControl,
  StyleSheet,
  Text,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type ScrollViewProps,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  Easing,
  Extrapolation,
  interpolate,
  interpolateColor,
  makeMutable,
  runOnJS,
  useAnimatedReaction,
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { create } from "zustand";
import { ArrowDown, RotateCcw, haptic } from "@repo/ui";
import { InnerScrollContext, type InnerPlace } from "./InnerScroll";
import { LoopView } from "./LoopView";

/** How far the finger travels before letting go refreshes. */
const PULL_THRESHOLD = 220;
/** Where the content rests while refreshing. */
const REFRESHING_PULL = 160;
/** Less than the distance after which Android's scroll view takes the touch for itself. */
const START_DISTANCE = 5;
const PILL_HEIGHT = 49;
const BACK_SPRING = { stiffness: 300, damping: 30 };

const PULLING = 0;
const RELEASE = 1;
const REFRESHING = 2;

interface PullTexts {
  pullText?: string;
  releaseText?: string;
  refreshingText?: string;
}

interface PullState {
  pull: SharedValue<number>;
  /** PULLING, RELEASE or REFRESHING. On the UI thread, so that the pill changes without waiting for a render. */
  phase: SharedValue<number>;
}

/**
 * The indicator of a full page is drawn over everything else, header included. Only one page is pulled at a time, so
 * they share one that is always mounted: building it as the finger starts to move made the page jerk.
 */
const pagePull: PullState = { pull: makeMutable(0), phase: makeMutable(PULLING) };
const usePageIndicator = create<{ texts: Required<PullTexts>; isRefreshing: boolean }>(() => ({
  texts: { pullText: "Pull to refresh", releaseText: "Release to refresh", refreshingText: "Refreshing" },
  isRefreshing: false,
}));

interface PullToRefreshProps extends PullTexts {
  onRefresh: () => Promise<unknown> | void;
  /** Inside a sheet: keep the indicator within the sheet. */
  inSheet?: boolean;
  disabled?: boolean;
  /** Set by the scroll view. */
  style?: StyleProp<ViewStyle>;
  children?: React.ReactElement<ScrollViewProps>;
}

/**
 * Pull to refresh of the web app: the content follows the finger and a pill drops from the top.
 * Give it to a scroll view or a list as `refreshControl`; on Android the scroll view renders itself inside it.
 */
export function PullToRefresh(props: PullToRefreshProps) {
  if (Platform.OS === "android") return <AndroidPullToRefresh {...props} />;
  return <NativePullToRefresh onRefresh={props.onRefresh} />;
}

function NativePullToRefresh({ onRefresh }: Pick<PullToRefreshProps, "onRefresh">) {
  const [isRefreshing, setIsRefreshing] = useState(false);
  return (
    <RefreshControl
      refreshing={isRefreshing}
      tintColor="#78C841"
      onRefresh={async () => {
        setIsRefreshing(true);
        try {
          await onRefresh();
        } finally {
          setIsRefreshing(false);
        }
      }}
    />
  );
}

function AndroidPullToRefresh({
  onRefresh,
  inSheet = false,
  disabled = false,
  pullText = "Pull to refresh",
  releaseText = "Release to refresh",
  refreshingText = "Refreshing",
  style,
  children,
}: PullToRefreshProps) {
  const pull = useSharedValue(0);
  const phase = useSharedValue(PULLING);
  const isAtTop = useSharedValue(true);
  const start = useSharedValue({ x: 0, y: 0 });
  const [isRefreshing, setIsRefreshing] = useState(false);

  /** The lists in the page that are not at their top: a pull there scrolls them. */
  const inner = useSharedValue<InnerPlace[]>([]);
  const places = useRef(new Map<string, InnerPlace>());
  const tellInner = useCallback(
    (id: string, place: InnerPlace | null) => {
      if (place) places.current.set(id, place);
      else if (!places.current.delete(id)) return;
      inner.value = [...places.current.values()];
    },
    [inner],
  );

  const latest = useRef({ onRefresh, texts: { pullText, releaseText, refreshingText } });
  latest.current = { onRefresh, texts: { pullText, releaseText, refreshingText } };

  // The page indicator follows the page that is being pulled
  const [isOwner, setIsOwner] = useState(false);
  useAnimatedReaction(
    () => ({ pull: pull.value, phase: phase.value }),
    (now, before) => {
      if (inSheet || !before) return;
      if (now.pull !== before.pull) pagePull.pull.value = now.pull;
      if (now.phase !== before.phase) pagePull.phase.value = now.phase;
    },
    [inSheet],
  );
  useEffect(() => {
    if (!isOwner || inSheet) return;
    return () => {
      pagePull.pull.value = 0;
      pagePull.phase.value = PULLING;
      usePageIndicator.setState({ isRefreshing: false });
    };
  }, [isOwner, inSheet]);

  const announce = useCallback(() => {
    if (inSheet) return;
    setIsOwner(true);
    const { texts } = latest.current;
    const shown = usePageIndicator.getState().texts;
    if (shown.pullText !== texts.pullText || shown.refreshingText !== texts.refreshingText) {
      usePageIndicator.setState({ texts });
    }
  }, [inSheet]);

  const refresh = useCallback(async () => {
    setIsRefreshing(true);
    if (!inSheet) usePageIndicator.setState({ isRefreshing: true });
    try {
      await latest.current.onRefresh();
    } finally {
      pull.value = withSpring(0, BACK_SPRING, (finished) => {
        if (finished) phase.value = PULLING;
      });
      setTimeout(() => {
        setIsRefreshing(false);
        if (!inSheet) usePageIndicator.setState({ isRefreshing: false });
      }, 400);
    }
  }, [inSheet, pull, phase]);

  // Built once: a new gesture object is attached again, which interrupts the finger that is pulling
  const pan = useMemo(
    () =>
      Gesture.Pan()
        .enabled(!disabled)
        .manualActivation(true)
        .onTouchesDown((e, manager) => {
          const touch = e.allTouches[0];
          const isInner =
            !!touch && inner.value.some(({ left, right }) => touch.absoluteX >= left && touch.absoluteX <= right);
          if (!isAtTop.value || isInner || phase.value === REFRESHING || !touch || e.numberOfTouches > 1) {
            manager.fail();
            return;
          }
          start.value = { x: touch.absoluteX, y: touch.absoluteY };
        })
        .onTouchesMove((e, manager) => {
          const touch = e.allTouches[0];
          if (!touch) return;
          const dx = Math.abs(touch.absoluteX - start.value.x);
          const dy = touch.absoluteY - start.value.y;
          if (dy > START_DISTANCE && dy > dx) manager.activate();
          else if (dy < -START_DISTANCE || dx > START_DISTANCE * 2) manager.fail();
        })
        .onStart((e) => {
          // Count from here, or the content would leap over the distance that was needed to tell a pull from a scroll
          start.value = { x: e.absoluteX, y: e.absoluteY };
          phase.value = PULLING;
          runOnJS(announce)();
        })
        .onUpdate((e) => {
          const distance = Math.max(0, e.absoluteY - start.value.y);
          pull.value = distance;
          const next = distance >= PULL_THRESHOLD ? RELEASE : PULLING;
          if (next === phase.value) return;
          phase.value = next;
          runOnJS(haptic.light)();
        })
        .onEnd((_, success) => {
          if (success && phase.value === RELEASE) {
            phase.value = REFRESHING;
            pull.value = withSpring(REFRESHING_PULL, { stiffness: 200, damping: 25 });
            runOnJS(refresh)();
            return;
          }
          pull.value = withSpring(0, BACK_SPRING, (finished) => {
            if (finished) phase.value = PULLING;
          });
        }),
    [disabled, inner, isAtTop, phase, pull, start, announce, refresh],
  );

  const contentStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: pull.value > 0 ? Math.pow(pull.value, 0.8) : 0 }],
  }));

  // Listen to the scroll view without taking its own listeners away
  const wasAtTop = useRef(true);
  const followScroll =
    (listener?: ((e: NativeSyntheticEvent<NativeScrollEvent>) => void) | null) =>
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      const atTop = e.nativeEvent.contentOffset.y <= 0.5;
      if (atTop !== wasAtTop.current) {
        wasAtTop.current = atTop;
        isAtTop.value = atTop;
      }
      listener?.(e);
    };

  return (
    <View style={[style, styles.clip]}>
      <GestureDetector gesture={pan}>
        <Animated.View collapsable={false} style={[styles.content, contentStyle]}>
          <InnerScrollContext.Provider value={tellInner}>
            {children &&
              React.cloneElement(children, {
                onScroll: followScroll(children.props.onScroll),
                onScrollEndDrag: followScroll(children.props.onScrollEndDrag),
                onMomentumScrollEnd: followScroll(children.props.onMomentumScrollEnd),
              })}
          </InnerScrollContext.Provider>
        </Animated.View>
      </GestureDetector>
      {inSheet ? (
        <Indicator
          pull={pull}
          phase={phase}
          isRefreshing={isRefreshing}
          pullText={pullText}
          releaseText={releaseText}
          refreshingText={refreshingText}
        />
      ) : null}
    </View>
  );
}

/** Draws the indicator of the page being pulled. Belongs at the root, above the navigation. */
export function PullToRefreshHost() {
  const { texts, isRefreshing } = usePageIndicator();
  const insets = useSafeAreaInsets();
  if (Platform.OS !== "android") return null;
  return <Indicator {...pagePull} {...texts} isRefreshing={isRefreshing} top={insets.top} />;
}

interface IndicatorProps extends Required<PullTexts>, PullState {
  isRefreshing: boolean;
  top?: number;
}

function Indicator({ pull, phase, isRefreshing, pullText, releaseText, refreshingText, top = 0 }: IndicatorProps) {
  const widths = useSharedValue([0, 0, 0]);
  const bounce = useSharedValue(0);
  const dark = useDerivedValue(() => withTiming(phase.value === PULLING ? 0 : 1, { duration: 400 }));
  const width = useDerivedValue(() => {
    const next = widths.value[phase.value] ?? 0;
    return next === 0 ? 0 : withSpring(next, { stiffness: 300, damping: 25 });
  });

  useAnimatedReaction(
    () => phase.value,
    (now, before) => {
      if (now !== RELEASE || before !== PULLING) return;
      bounce.value = withSequence(
        withTiming(1, { duration: 90, easing: Easing.out(Easing.quad) }),
        withSpring(0, { stiffness: 700, damping: 20 }),
      );
    },
  );

  const dropStyle = useAnimatedStyle(() => {
    const progress = Math.min(pull.value / PULL_THRESHOLD, 1.5);
    return {
      opacity: interpolate(progress, [0, 0.1, 0.3], [0, 0, 1], Extrapolation.CLAMP),
      transform: [
        { translateY: Math.pow(Math.max(0, pull.value), 0.75) + 12 },
        { scale: interpolate(progress, [0, 0.2, 0.8, 1], [0, 0.4, 0.9, 1], Extrapolation.CLAMP) },
      ],
    };
  });
  const pillStyle = useAnimatedStyle(() => ({
    width: width.value,
    backgroundColor: interpolateColor(dark.value, [0, 1], ["#FFFFFF", "#1A1A1A"]),
    transform: [{ translateY: -12 * bounce.value }, { scale: 1 + 0.25 * bounce.value }],
  }));

  const layer = { phase, widths };
  return (
    <Animated.View pointerEvents="none" style={[styles.drop, { top: top - 48 }, dropStyle]}>
      <Animated.View style={[styles.pill, pillStyle]}>
        <PillContent {...layer} own={PULLING} text={pullText} color="#1F2937">
          <ArrowDown size={20} strokeWidth={3} color="#9CA3AF" />
        </PillContent>
        <PillContent {...layer} own={RELEASE} text={releaseText} color="#FFFFFF">
          <RotateCcw size={20} strokeWidth={3} color="#A3E635" />
        </PillContent>
        <PillContent {...layer} own={REFRESHING} text={refreshingText} color="#A3E635">
          <View style={styles.dots}>
            {[0, 1, 2].map((i) =>
              isRefreshing ? (
                <LoopView
                  key={i}
                  from={{ translateY: 0 }}
                  to={{ translateY: -5 }}
                  duration={300}
                  delay={i * 150}
                  reverse
                  style={styles.dot}
                />
              ) : (
                <View key={i} style={styles.dot} />
              ),
            )}
          </View>
        </PillContent>
      </Animated.View>
    </Animated.View>
  );
}

interface PillContentProps {
  own: number;
  phase: SharedValue<number>;
  widths: SharedValue<number[]>;
  text: string;
  color: string;
  children: React.ReactNode;
}

/** Icon and text of one phase. All three are there from the start and take over from each other. */
function PillContent({ own, phase, widths, text, color, children }: PillContentProps) {
  const isOn = useDerivedValue(() => withTiming(phase.value === own ? 1 : 0, { duration: 200 }));
  const icon = useAnimatedStyle(() => ({ transform: [{ scale: 0.2 + 0.8 * isOn.value }] }));
  const label = useAnimatedStyle(() => ({ transform: [{ scale: 0.9 + 0.1 * isOn.value }] }));
  const fade = useAnimatedStyle(() => ({ opacity: isOn.value }));

  return (
    <Animated.View style={[styles.pillInner, fade]}>
      <View
        style={styles.row}
        onLayout={(e) => {
          const next = Math.ceil(e.nativeEvent.layout.width);
          widths.modify((all) => {
            "worklet";
            all[own] = next;
            return all;
          });
        }}
      >
        <Animated.View style={icon}>{children}</Animated.View>
        <Animated.View style={label}>
          <Text className="text-[14px] leading-[21px] font-bold tracking-tight" style={{ color }}>
            {text}
          </Text>
        </Animated.View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  clip: { overflow: "hidden" },
  content: { flexGrow: 1, flexShrink: 1 },
  drop: { position: "absolute", left: 0, right: 0, alignItems: "center", zIndex: 9999 },
  pill: {
    height: PILL_HEIGHT,
    borderRadius: PILL_HEIGHT / 2,
    alignItems: "center",
    justifyContent: "center",
    boxShadow: "0 0 50px rgba(0,0,0,0.18)",
  },
  // Wider than the pill, so the text never wraps while the pill grows
  pillInner: { position: "absolute", width: 400, alignItems: "center" },
  row: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 24 },
  dots: { flexDirection: "row", alignItems: "center", gap: 6, padding: 4 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: "#FFFFFF" },
});
