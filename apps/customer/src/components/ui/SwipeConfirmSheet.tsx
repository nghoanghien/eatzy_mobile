import React, { useEffect, useState } from "react";
import { Easing as RNEasing, StyleSheet, Text, View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  Easing,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";
import { LinearGradient } from "expo-linear-gradient";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LoopView } from "./LoopView";
import { ProcessingRing } from "./ProcessingRing";
import {
  ChevronsRight,
  MotiView,
  Overlay,
  OverlayBackdrop,
  OverlayPanel,
  X,
  haptic,
  playUiSound,
  type SwipeConfirmationSheetProps,
  Pressable,
} from "@repo/ui";

const TRACK_HEIGHT = 56;
/** Knob (44) plus its 6px padding on both sides. */
const KNOB_BOX = 56;

const THEME = {
  success: { track: "#78C841", fill: "#78C841", accent: "#78C841" },
  warning: { track: "#FF9B2F", fill: "#FF9B2F", accent: "#FF9B2F" },
  danger: { track: "#DC2626", fill: "#EF4444", accent: "#EF4444" },
} as const;

/** The "slide to confirm" sheet of the web app, given to `SwipeConfirmationProvider`. */
export function SwipeConfirmSheet({ isOpen, isProcessing, config, onClose, onConfirm }: SwipeConfirmationSheetProps) {
  const insets = useSafeAreaInsets();
  const [isCompleted, setIsCompleted] = useState(false);
  const theme = THEME[config.type ?? "warning"];
  const close = isCompleted || isProcessing ? () => {} : onClose;

  useEffect(() => {
    if (isOpen) setIsCompleted(false);
  }, [isOpen]);

  return (
    <Overlay visible={isOpen} animationType="panel" onRequestClose={close}>
      <View className="flex-1 justify-end">
        <OverlayBackdrop className="bg-black/[0.55]" onPress={close} />
        <OverlayPanel stiffness={200} damping={25} className="mx-2">
          <MotiView
            from={{ scale: 0.9 }}
            animate={{ scale: 1 }}
            transition={{ type: "timing", duration: 300 }}
            className="rounded-t-[36px] overflow-hidden"
            // The web blurs the page through a half white panel; this is the colour that gives
            style={{ backgroundColor: "#ABABAB", paddingBottom: insets.bottom }}
          >
            <View
              pointerEvents="none"
              className="rounded-t-[36px]"
              style={[StyleSheet.absoluteFill, { boxShadow: "inset 0 0 16px 8px rgba(255,255,255,0.3)" }]}
            />

            <Enter y={-20} delay={100}>
              <View className="p-6 border-b border-white/10 flex-row items-center justify-between">
                <Text className="flex-1 text-xl font-bold text-gray-800 tracking-tight">{config.title}</Text>
                <Pressable
                  onPress={close}
                  accessibilityLabel="Close"
                  hitSlop={8}
                  className="p-2 rounded-2xl bg-white/20 active:scale-95"
                  style={{ boxShadow: "inset 0 0 12px 8px rgba(255,255,255,0.4)" }}
                >
                  <X size={18} color="#4B5563" />
                </Pressable>
              </View>
            </Enter>

            {isProcessing ? (
              <MotiView
                from={{ opacity: 0, scale: 0.8, translateY: 20 }}
                animate={{ opacity: 1, scale: 1, translateY: 0 }}
                transition={{ type: "timing", duration: 500, easing: Easing.bezier(0.4, 0, 0.2, 1) }}
                className="p-10 items-center justify-center"
              >
                <View
                  className="p-4 rounded-2xl mb-6 bg-white/5 border border-white/10"
                  style={{ boxShadow: `0 0 20px ${theme.accent}20` }}
                >
                  {/* The glow breathes: a wider shadow comes and goes over the still one */}
                  <LoopView
                    from={{ opacity: 0 }}
                    to={{ opacity: 1 }}
                    duration={1000}
                    easing={RNEasing.inOut(RNEasing.ease)}
                    reverse
                    style={[styles.glow, { boxShadow: `0 0 30px ${theme.accent}30` }]}
                  />
                  <ProcessingRing color={theme.accent} />
                </View>
                <MotiView
                  from={{ opacity: 0, translateY: 10 }}
                  animate={{ opacity: 1, translateY: 0 }}
                  transition={{ type: "timing", duration: 400, delay: 300, easing: Easing.out(Easing.ease) }}
                >
                  <Text className="text-base text-gray-700 text-center font-medium tracking-wide">
                    Eatzy đang xử lý, sẽ xong ngay thôi...
                  </Text>
                </MotiView>
              </MotiView>
            ) : (
              <Enter y={20} delay={200}>
                <View className="p-6">
                  <Text className="text-base leading-[26px] text-gray-700 mb-8 text-center">{config.description}</Text>
                  <Enter y={20} delay={500}>
                    <View className="mb-4 items-center">
                      <Slider
                        text={isCompleted ? "Đã xác nhận!" : config.confirmText || "Xác nhận"}
                        track={theme.track}
                        fill={theme.fill}
                        disabled={isCompleted}
                        onComplete={() => {
                          haptic.success();
                          playUiSound("confirmed");
                          setIsCompleted(true);
                          onConfirm();
                        }}
                      />
                    </View>
                    {isCompleted ? (
                      <LoopView
                        from={{ opacity: 0.6 }}
                        to={{ opacity: 1 }}
                        duration={750}
                        easing={RNEasing.inOut(RNEasing.ease)}
                        reverse
                      >
                        <Text className="text-sm text-gray-700 text-center">Đang chuẩn bị xử lý...</Text>
                      </LoopView>
                    ) : (
                      <Text className="text-sm text-gray-600 text-center">Vuốt nút sang phải để xác nhận</Text>
                    )}
                  </Enter>
                </View>
              </Enter>
            )}
          </MotiView>
        </OverlayPanel>
      </View>
    </Overlay>
  );
}

function Enter({ y, delay, children }: { y: number; delay: number; children: React.ReactNode }) {
  return (
    <MotiView
      from={{ opacity: 0, translateY: y }}
      animate={{ opacity: 1, translateY: 0 }}
      transition={{ type: "timing", duration: 400, delay, easing: Easing.out(Easing.ease) }}
    >
      {children}
    </MotiView>
  );
}

interface SliderProps {
  text: string;
  track: string;
  fill: string;
  disabled: boolean;
  onComplete: () => void;
}

function Slider({ text, track, fill, disabled, onComplete }: SliderProps) {
  const [width, setWidth] = useState(0);
  const x = useSharedValue(0);
  const isDone = useSharedValue(false);
  const quarter = useSharedValue(0);
  const maxDrag = Math.max(1, width - KNOB_BOX);

  const pan = Gesture.Pan()
    .enabled(!disabled && width > 0)
    .activeOffsetX([-4, 4])
    .onUpdate((e) => {
      if (isDone.value) return;
      x.value = Math.max(0, Math.min(e.translationX, maxDrag));
      const passed = Math.floor((x.value / maxDrag) * 4);
      if (passed !== quarter.value && passed < 4) runOnJS(playUiSound)("tick");
      quarter.value = passed;
      if (x.value >= maxDrag * 0.95) {
        isDone.value = true;
        x.value = maxDrag;
        runOnJS(onComplete)();
      }
    })
    .onFinalize(() => {
      if (isDone.value) return;
      if (quarter.value > 0) runOnJS(playUiSound)("slideBack");
      quarter.value = 0;
      x.value = withTiming(0, { duration: 300, easing: Easing.out(Easing.ease) });
    });

  const knobStyle = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));
  const fillStyle = useAnimatedStyle(() => ({ transform: [{ translateX: x.value - maxDrag }] }), [maxDrag]);

  return (
    <GestureDetector gesture={pan}>
      <View
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
        className="w-full max-w-80 rounded-full overflow-hidden justify-center"
        style={{
          height: TRACK_HEIGHT,
          backgroundColor: disabled ? "#D1D5DB" : track,
          opacity: disabled ? 0.8 : 1,
        }}
      >
        {!disabled && width > 0 && (
          <>
            <Animated.View style={[styles.fill, { width: maxDrag, backgroundColor: fill }, fillStyle]} />
            <Shimmer width={width} duration={3000} alpha={0.4} />
          </>
        )}
        <Text numberOfLines={1} className="pl-14 pr-4 text-center text-white text-lg font-semibold">
          {text}
        </Text>
        <Animated.View style={[styles.knobBox, knobStyle]}>
          <View
            className="w-11 h-11 rounded-full bg-white items-center justify-center overflow-hidden"
            style={{ boxShadow: "0 4px 6px -1px rgba(0,0,0,0.1)" }}
          >
            <ChevronsRight size={28} color="#404040" strokeWidth={2.5} />
            {!disabled && <Shimmer width={44} duration={2000} alpha={0.6} />}
          </View>
        </Animated.View>
      </View>
    </GestureDetector>
  );
}

/** Light band sweeping to the right (web: a 200% wide gradient moving from 200% to -200%). */
function Shimmer({ width, duration, alpha }: { width: number; duration: number; alpha: number }) {
  const t = useSharedValue(0);
  useEffect(() => {
    // The gradient repeats every two widths, so half of the web's cycle already loops cleanly
    t.value = withRepeat(withTiming(1, { duration: duration / 2, easing: Easing.linear }), -1);
  }, [duration, t]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateX: (t.value - 1) * 2 * width }] }), [width]);
  const clear = "rgba(255,255,255,0)";
  const light = `rgba(255,255,255,${alpha})`;
  return (
    <Animated.View pointerEvents="none" style={[styles.shimmer, { width: width * 4 }, style]}>
      <LinearGradient
        colors={[clear, light, clear, light, clear]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={StyleSheet.absoluteFill}
      />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  glow: { ...StyleSheet.absoluteFillObject, borderRadius: 16 },
  fill: { position: "absolute", left: 0, top: 0, bottom: 0 },
  shimmer: { position: "absolute", left: 0, top: 0, bottom: 0 },
  knobBox: { position: "absolute", left: 0, top: 0, padding: 6 },
});
