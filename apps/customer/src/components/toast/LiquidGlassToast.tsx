import React, { useEffect, useRef } from "react";
import { Pressable, Text, View, useWindowDimensions } from "react-native";
import { BlurView } from "expo-blur";
import { Image } from "expo-image";
import * as Haptics from "expo-haptics";
import { Shadow } from "react-native-shadow-2";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, { runOnJS, useAnimatedStyle, useSharedValue, withSpring } from "react-native-reanimated";
import { MotiView, X } from "@repo/ui";
import { InsetGlow } from "@/components/ui/InsetGlow";
import type { ToastItem } from "./toast-store";
import { ToastGlyph, resolveTheme } from "./toast-theme";

interface LiquidGlassToastProps {
  toast: ToastItem;
  index: number;
  isTop: boolean;
  isExpanded: boolean;
  collapsedY: number;
  isPaused: boolean;
  /** Bumps whenever the user touches the stack so every countdown restarts. */
  resetKey: number;
  onPress: () => void;
  onHeightChange: (id: string, height: number) => void;
  onDismiss: (id: string) => void;
}

const SPRING = { type: "spring", stiffness: 150, damping: 18, mass: 0.7 } as const;

/**
 * Native port of StructPaper's `LiquidGlassToast`: a translucent, tinted "dynamic island" that hangs
 * from the top edge, with an inner colour glow, spring in/out, Sonner-style stacking and swipe-up dismissal.
 * Tap = expand the stack (replaces desktop hover) and reveal full text.
 */
export function LiquidGlassToast({
  toast,
  index,
  isTop,
  isExpanded,
  collapsedY,
  isPaused,
  resetKey,
  onPress,
  onHeightChange,
  onDismiss,
}: LiquidGlassToastProps) {
  const { width } = useWindowDimensions();
  const { id, title, description, duration = 3500, action, dismissible = true, avatarUrl, chips } = toast;
  const theme = resolveTheme(toast);

  const isInline = Boolean(toast.inline && description?.trim());
  const isTwoLine = Boolean(!isInline && description?.trim());
  const cleanTitle = title.endsWith(":") ? title.slice(0, -1).trim() : title;

  const isStacked = !isExpanded && index > 0;
  const targetY = isStacked ? collapsedY : 0;
  const targetOpacity = isStacked ? (index === 1 ? 0.94 : index === 2 ? 0.8 : 0) : 1;

  // ----- auto dismiss with pause/resume -----
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const remaining = useRef(duration);
  const startedAt = useRef(Date.now());

  useEffect(() => {
    remaining.current = duration;
    startedAt.current = Date.now();
  }, [resetKey, duration]);

  useEffect(() => {
    if (duration === Infinity) return;
    if (!isPaused) {
      startedAt.current = Date.now();
      timer.current = setTimeout(() => onDismiss(id), remaining.current);
    }
    return () => {
      if (timer.current) {
        clearTimeout(timer.current);
        timer.current = null;
        if (isPaused) return;
        remaining.current = Math.max(0, remaining.current - (Date.now() - startedAt.current));
      }
    };
  }, [id, duration, isPaused, resetKey, onDismiss]);

  // Haptic tick when a fresh toast lands on top
  useEffect(() => {
    if (index !== 0) return;
    const kind =
      toast.type === "error"
        ? Haptics.NotificationFeedbackType.Error
        : toast.type === "warning"
          ? Haptics.NotificationFeedbackType.Warning
          : Haptics.NotificationFeedbackType.Success;
    if (toast.type !== "loading") void Haptics.notificationAsync(kind).catch(() => undefined);
  }, [id]); // eslint-disable-line react-hooks/exhaustive-deps

  // ----- swipe up to dismiss -----
  const dragY = useSharedValue(0);
  const pan = Gesture.Pan()
    .enabled(dismissible && index === 0)
    .activeOffsetY([-8, 8])
    .onUpdate((e) => {
      dragY.value = Math.min(0, e.translationY);
    })
    .onEnd((e) => {
      if (e.translationY < -28 || e.velocityY < -500) {
        dragY.value = withSpring(-140, { damping: 20 });
        runOnJS(onDismiss)(id);
      } else {
        dragY.value = withSpring(0, { damping: 18 });
      }
    });
  const dragStyle = useAnimatedStyle(() => ({ transform: [{ translateY: dragY.value }] }));

  const radius = 26;
  const maxWidth = Math.min(width - 24, isExpanded ? 520 : 460);

  return (
    <GestureDetector gesture={pan}>
      <Animated.View style={[dragStyle, { zIndex: isStacked ? (index === 1 ? 40 : index === 2 ? 30 : 20) : 50 - index }]} pointerEvents={isStacked && index >= 3 ? "none" : "auto"}>
        <MotiView
          from={{ translateY: -64, opacity: 0 }}
          animate={{ translateY: targetY, opacity: targetOpacity }}
          exit={{ translateY: -64, opacity: 0 }}
          transition={SPRING}
          onLayout={(e) => onHeightChange(id, e.nativeEvent.layout.height)}
        >
          <Shadow
            distance={14}
            offset={[0, 10]}
            startColor="rgba(0,0,0,0.10)"
            endColor="rgba(0,0,0,0)"
            style={{ borderBottomLeftRadius: radius, borderBottomRightRadius: radius, borderTopLeftRadius: isTop ? 0 : radius, borderTopRightRadius: isTop ? 0 : radius }}
            sides={{ top: !isTop, bottom: true, start: true, end: true }}
          >
            <Pressable onPress={onPress}>
              <View
                style={{
                  minWidth: 280,
                  maxWidth,
                  overflow: "hidden",
                  backgroundColor: theme.background,
                  borderColor: theme.border,
                  borderWidth: 2,
                  borderTopWidth: isTop ? 0 : 2,
                  borderBottomLeftRadius: radius,
                  borderBottomRightRadius: radius,
                  borderTopLeftRadius: isTop ? 0 : radius,
                  borderTopRightRadius: isTop ? 0 : radius,
                }}
              >
                <BlurView intensity={35} tint="light" style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }} />
                <InsetGlow color={theme.glow} />

                <View className="flex-row items-center justify-between gap-3 px-3.5" style={{ paddingVertical: isTwoLine || chips?.length ? 12 : 10, minHeight: 44 }}>
                  <View className="flex-row flex-1 min-w-0 gap-2.5" style={{ alignItems: isExpanded && isTwoLine ? "flex-start" : "center" }}>
                    {avatarUrl ? (
                      <View className="w-10 h-10 rounded-2xl overflow-hidden bg-white/60 border border-white/70">
                        <Image source={{ uri: avatarUrl }} style={{ width: "100%", height: "100%" }} contentFit="cover" />
                        <View
                          className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full items-center justify-center"
                          style={{ backgroundColor: theme.badge }}
                        >
                          <ToastGlyph toast={toast} size={9} />
                        </View>
                      </View>
                    ) : (
                      <View className="w-6 h-6 rounded-full items-center justify-center" style={{ backgroundColor: theme.badge }}>
                        <ToastGlyph toast={toast} />
                      </View>
                    )}

                    <View className="flex-1 min-w-0 justify-center">
                      {isInline ? (
                        <Text numberOfLines={isExpanded ? undefined : 1} className="text-[13px] text-zinc-950 leading-[17px]">
                          <Text className="font-extrabold">{cleanTitle}: </Text>
                          <Text className="text-[12px] text-zinc-500 font-semibold">{description}</Text>
                        </Text>
                      ) : (
                        <>
                          <Text numberOfLines={isExpanded ? undefined : 1} className="font-extrabold text-[13px] text-zinc-950 leading-[17px]" style={{ letterSpacing: -0.2 }}>
                            {title}
                          </Text>
                          {isTwoLine && (
                            <Text numberOfLines={isExpanded ? undefined : 2} className="text-[12px] text-zinc-500 font-semibold leading-[16px] mt-0.5">
                              {description}
                            </Text>
                          )}
                          {chips && chips.length > 0 && (
                            <View className="flex-row flex-wrap gap-1 mt-1.5">
                              {chips.map((c) => (
                                <View key={c} className="px-2 py-0.5 rounded-full bg-white/60 border border-white/70">
                                  <Text className="text-[10px] font-bold text-zinc-600">{c}</Text>
                                </View>
                              ))}
                            </View>
                          )}
                        </>
                      )}
                    </View>
                  </View>

                  <View className="flex-row items-center gap-1.5 ml-1" style={{ alignSelf: isExpanded && isTwoLine ? "flex-start" : "center" }}>
                    {action && (
                      <Pressable
                        onPress={() => {
                          action.onClick();
                          onDismiss(id);
                        }}
                        className="px-2.5 py-1 rounded-xl bg-zinc-950 active:opacity-80"
                      >
                        <Text className="text-[11px] font-extrabold text-white">{action.label}</Text>
                      </Pressable>
                    )}
                    {dismissible && (
                      <Pressable
                        onPress={() => onDismiss(id)}
                        hitSlop={8}
                        className="w-6 h-6 rounded-full bg-black/5 items-center justify-center active:bg-black/10"
                        accessibilityLabel="Đóng thông báo"
                      >
                        <X size={14} color="#71717A" strokeWidth={2.4} />
                      </Pressable>
                    )}
                  </View>
                </View>
              </View>
            </Pressable>
          </Shadow>
        </MotiView>
      </Animated.View>
    </GestureDetector>
  );
}
