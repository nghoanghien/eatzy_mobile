import React, { useCallback, useEffect, useId, useRef, useState } from "react";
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
  Extrapolation,
  interpolate,
  interpolateColor,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { create } from "zustand";
import { ArrowDown, MotiView, RotateCcw, haptic } from "@repo/ui";
import { LoopView } from "./LoopView";

/** How far the finger travels before letting go refreshes. */
const PULL_THRESHOLD = 220;
/** Where the content rests while refreshing. */
const REFRESHING_PULL = 160;
/** Less than the distance after which Android's scroll view takes the touch for itself. */
const START_DISTANCE = 5;
const PILL_HEIGHT = 49;
const BACK_SPRING = { stiffness: 300, damping: 30 };

type Phase = "pull" | "release" | "refreshing";

interface PullTexts {
  pullText?: string;
  releaseText?: string;
  refreshingText?: string;
}

interface IndicatorProps extends Required<PullTexts> {
  pull: SharedValue<number>;
  phase: Phase;
}

/** The indicator of a full page is drawn over everything else, header included. */
const usePageIndicator = create<{ owner: string | null; props: IndicatorProps | null }>(() => ({
  owner: null,
  props: null,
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
  const id = useId();
  const [phase, setPhase] = useState<Phase | null>(null);
  const isMounted = useRef(true);
  const pull = useSharedValue(0);
  const isAtTop = useSharedValue(true);
  const start = useSharedValue({ x: 0, y: 0 });
  const hasReached = useSharedValue(false);

  useEffect(() => {
    isMounted.current = true;
    return () => {
      isMounted.current = false;
    };
  }, []);

  const showPhase = useCallback((next: Phase, withHaptic: boolean) => {
    if (withHaptic) haptic.light();
    setPhase(next);
  }, []);

  const hide = useCallback(() => setPhase((current) => (current === "refreshing" ? current : null)), []);

  const refresh = async () => {
    setPhase("refreshing");
    try {
      await onRefresh();
    } finally {
      if (isMounted.current) {
        pull.value = withSpring(0, BACK_SPRING, (finished) => {
          if (finished) runOnJS(setPhase)(null);
        });
      }
    }
  };

  const pan = Gesture.Pan()
    .enabled(!disabled && phase !== "refreshing")
    .manualActivation(true)
    .onTouchesDown((e, manager) => {
      const touch = e.allTouches[0];
      if (!isAtTop.value || !touch || e.numberOfTouches > 1) {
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
    .onStart(() => {
      hasReached.value = false;
      runOnJS(showPhase)("pull", false);
    })
    .onUpdate((e) => {
      const distance = Math.max(0, e.absoluteY - start.value.y);
      pull.value = distance;
      const reached = distance >= PULL_THRESHOLD;
      if (reached === hasReached.value) return;
      hasReached.value = reached;
      runOnJS(showPhase)(reached ? "release" : "pull", true);
    })
    .onEnd((_, success) => {
      if (success && hasReached.value) {
        pull.value = withSpring(REFRESHING_PULL, { stiffness: 200, damping: 25 });
        runOnJS(refresh)();
        return;
      }
      pull.value = withSpring(0, BACK_SPRING, (finished) => {
        if (finished) runOnJS(hide)();
      });
    });

  const contentStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: pull.value > 0 ? Math.pow(pull.value, 0.8) : 0 }],
  }));

  const isOnPage = phase !== null && !inSheet;
  useEffect(() => {
    if (!isOnPage || !phase) return;
    usePageIndicator.setState({ owner: id, props: { pull, phase, pullText, releaseText, refreshingText } });
  }, [id, isOnPage, phase, pull, pullText, releaseText, refreshingText]);
  useEffect(() => {
    if (!isOnPage) return;
    return () => {
      if (usePageIndicator.getState().owner === id) usePageIndicator.setState({ owner: null, props: null });
    };
  }, [id, isOnPage]);

  // Listen to the scroll view without taking its own listeners away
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
  const wasAtTop = useRef(true);

  return (
    <View style={[style, styles.clip]}>
      <GestureDetector gesture={pan}>
        <Animated.View collapsable={false} style={[styles.content, contentStyle]}>
          {children &&
            React.cloneElement(children, {
              onScroll: followScroll(children.props.onScroll),
              onScrollEndDrag: followScroll(children.props.onScrollEndDrag),
              onMomentumScrollEnd: followScroll(children.props.onMomentumScrollEnd),
            })}
        </Animated.View>
      </GestureDetector>
      {inSheet && phase ? (
        <Indicator
          pull={pull}
          phase={phase}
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
  const props = usePageIndicator((s) => s.props);
  const insets = useSafeAreaInsets();
  if (!props) return null;
  return <Indicator {...props} top={insets.top} />;
}

function Indicator({ pull, phase, pullText, releaseText, refreshingText, top = 0 }: IndicatorProps & { top?: number }) {
  const isDark = phase !== "pull";
  const dark = useSharedValue(isDark ? 1 : 0);
  const bounce = useSharedValue(0);
  const width = useSharedValue(0);

  useEffect(() => {
    dark.value = withTiming(isDark ? 1 : 0, { duration: 400 });
  }, [isDark, dark]);
  useEffect(() => {
    if (phase !== "release") return;
    const spring = { stiffness: 700, damping: 20 };
    bounce.value = withSequence(withSpring(1, { ...spring, overshootClamping: true }), withSpring(0, spring));
  }, [phase, bounce]);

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

  const text = phase === "refreshing" ? refreshingText : phase === "release" ? releaseText : pullText;
  const textColor = phase === "refreshing" ? "#A3E635" : phase === "release" ? "#FFFFFF" : "#1F2937";

  return (
    <Animated.View pointerEvents="none" style={[styles.drop, { top: top - 48 }, dropStyle]}>
      <Animated.View style={[styles.pill, pillStyle]}>
        <View style={styles.pillInner}>
          <View
            style={styles.row}
            onLayout={(e) => {
              const next = e.nativeEvent.layout.width;
              width.value = width.value === 0 ? next : withSpring(next, { stiffness: 300, damping: 25 });
            }}
          >
            {phase === "refreshing" ? (
              <View style={styles.dots}>
                {[0, 1, 2].map((i) => (
                  <LoopView
                    key={i}
                    from={{ translateY: 0 }}
                    to={{ translateY: -5 }}
                    duration={300}
                    delay={i * 150}
                    reverse
                    style={styles.dot}
                  />
                ))}
              </View>
            ) : (
              <MotiView key={phase} from={{ scale: 0.2, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}>
                {phase === "release" ? (
                  <RotateCcw size={20} strokeWidth={3} color="#A3E635" />
                ) : (
                  <ArrowDown size={20} strokeWidth={3} color="#9CA3AF" />
                )}
              </MotiView>
            )}
            <MotiView key={`${phase}-text`} from={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}>
              <Text className="text-[14px] leading-[21px] font-bold tracking-tight" style={{ color: textColor }}>
                {text}
              </Text>
            </MotiView>
          </View>
        </View>
      </Animated.View>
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
  pillInner: { width: 400, alignItems: "center" },
  row: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 24 },
  dots: { flexDirection: "row", alignItems: "center", gap: 6, padding: 4 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: "#FFFFFF" },
});
