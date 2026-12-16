import React, { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  interpolate,
  runOnJS,
  runOnUI,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { BlurredBackdrop } from "./BlurredBackdrop";
import { LoopView } from "./LoopView";
import { SheetPanel } from "./SheetPanel";
import { OnSheetAway, SheetEntrance } from "./SheetAway";
import { useIdleReady } from "../hooks/useIdleReady";
import {
  ArrowRight,
  CONFIRM_BACKDROP,
  CONFIRM_OVERLAY,
  Check,
  LoaderCircle,
  Overlay,
  OverlayBackdrop,
  ShoppingBag,
  X,
  haptic,
  playUiSound,
  type SwipeConfirmationSheetProps,
  Pressable,
} from "@repo/ui";

const INSET = 5;
const KNOB = 52;
/** The knob with the space around it. */
const KNOB_BOX = KNOB + INSET * 2;
/** Let go from here on, it goes the rest of the way by itself. */
const ENOUGH = 0.88;
/** "Confirmed" can be read before it says that it is working. */
const CONFIRMED_MS = 900;

// The way it moves and sounds is that of "Add To Cart" in Pin UI (MIT), https://github.com/shadcn-labs/Pin-UI
const ENTER = { type: "spring", stiffness: 240, damping: 28, mass: 0.9 } as const;
const SNAP = { stiffness: 620, damping: 18, mass: 0.6 };
const TO_END = { stiffness: 300, damping: 28, mass: 0.7 };
const TO_START = { stiffness: 420, damping: 30, mass: 0.8 };

const ACCENT = { success: "#78C841", warning: "#FF9B2F", danger: "#EF4444" } as const;

/** The "slide to confirm" sheet, given to `SwipeConfirmationProvider`. */
const WORDS = {
  vi: { confirm: "Vuốt để xác nhận", done: "Đã xác nhận!", working: "Đang xử lý..." },
  en: { confirm: "Slide to confirm", done: "Confirmed!", working: "Processing..." },
};

interface SwipeConfirmSheetProps extends SwipeConfirmationSheetProps {
  language?: keyof typeof WORDS;
  /** The page behind it goes out of focus. */
  isBlurred?: boolean;
}

export function SwipeConfirmSheet(props: SwipeConfirmSheetProps) {
  const { isOpen, isProcessing, config, onClose, onConfirm, language = "vi", isBlurred } = props;
  const words = WORDS[language];
  const type = config.type ?? "warning";
  const close = isProcessing ? () => {} : onClose;
  const isPrepared = useIdleReady(1500);
  /** Another slider for the next question. */
  const [visit, setVisit] = useState(0);

  return (
    <Overlay
      visible={isOpen}
      name={CONFIRM_OVERLAY}
      keepMounted={isPrepared}
      animationType="panel"
      onRequestClose={close}
    >
      <OnSheetAway onAway={() => setVisit((n) => n + 1)} />
      <View className="flex-1 justify-end">
        {isBlurred ? (
          <BlurredBackdrop name={CONFIRM_BACKDROP} shade="bg-black/50" onPress={close} />
        ) : (
          <OverlayBackdrop name={CONFIRM_BACKDROP} className="bg-black/50" onPress={close} />
        )}
        <SheetPanel stiffness={200} damping={25} maxWidth={480} bottom={20} className="bg-white">
          <View className="px-6 pt-7">
            <Enter index={0}>
              <View className="flex-row items-center justify-between gap-4">
                <Text className="flex-1 text-[22px] leading-[29px] font-extrabold tracking-tight text-[#1A1A1A]">
                  {config.title}
                </Text>
                <Pressable
                  onPress={close}
                  accessibilityLabel="Close"
                  className={`w-10 h-10 rounded-full bg-gray-100 items-center justify-center active:scale-95 ${
                    isProcessing ? "opacity-40" : ""
                  }`}
                >
                  <X size={20} color="#6B7280" />
                </Pressable>
              </View>
            </Enter>

            <Enter index={1}>
              <Text className="mt-2 text-[15px] leading-[22px] font-medium text-gray-500">{config.description}</Text>
            </Enter>

            {config.amount ? (
              <Enter index={2}>
                <View className="mt-6 flex-row items-center justify-between">
                  <View>
                    <Text className="text-[13px] font-semibold text-gray-400">Total</Text>
                    <Text className="mt-0.5 text-[32px] leading-[40px] font-extrabold tracking-tight text-[#1A1A1A]">
                      {config.amount}
                    </Text>
                  </View>
                  <View className="w-16 h-16 rounded-full bg-lime-100 items-center justify-center">
                    <ShoppingBag size={26} color="#4D7C0F" strokeWidth={2.2} />
                  </View>
                </View>
              </Enter>
            ) : null}

            <Enter index={3}>
              <View className="mt-6">
                <SwipeSlider
                  key={visit}
                  text={config.confirmText}
                  type={type}
                  language={language}
                  onComplete={onConfirm}
                />
              </View>
            </Enter>
          </View>
        </SheetPanel>
      </View>
    </Overlay>
  );
}

const BELOW = { opacity: 0, translateY: 14 };

/** One after the other. */
function Enter({ index, children }: { index: number; children: React.ReactNode }) {
  return (
    <SheetEntrance from={BELOW} transition={{ ...ENTER, delay: 60 + index * 55 }}>
      {children}
    </SheetEntrance>
  );
}

export interface SwipeSliderProps {
  /** What sliding does; the general words when left out. */
  text?: string;
  type?: keyof typeof ACCENT;
  language?: keyof typeof WORDS;
  /** Nothing to confirm yet: `text` says what it waits for. */
  isDisabled?: boolean;
  onComplete: () => void;
}

const DONE_TEXT = "text-base leading-6 font-bold tracking-tight text-white";

const grab = () => {
  haptic.light();
  playUiSound("grab");
};
const tick = () => {
  haptic.selection();
  playUiSound("tick");
};

/** "Slide to confirm". It stays at its end once it is through: give it a new `key` to start again. */
export function SwipeSlider({
  text: ownText,
  type = "success",
  language = "vi",
  isDisabled = false,
  onComplete,
}: SwipeSliderProps) {
  const words = WORDS[language];
  const text = ownText || words.confirm;
  const accent = ACCENT[type];
  const [width, setWidth] = useState(0);
  const [isConfirmed, setIsConfirmed] = useState(false);
  const x = useSharedValue(0);
  const grip = useSharedValue(1);
  // What follows the release plays by itself: React is busy with the order just then
  const done = useSharedValue(0);
  const pop = useSharedValue(0);
  const working = useSharedValue(0);
  const isDone = useSharedValue(false);
  const quarter = useSharedValue(0);
  const travel = Math.max(1, width - KNOB_BOX);

  const complete = () => {
    setIsConfirmed(true);
    haptic.success();
    playUiSound(type === "success" ? "ordered" : "confirmed");
    onComplete();
  };

  const finish = () => {
    "worklet";
    isDone.value = true;
    x.value = withSpring(travel, TO_END);
    done.value = withTiming(1, { duration: 200 });
    pop.value = withDelay(80, withSpring(1, SNAP));
    working.value = withDelay(CONFIRMED_MS, withTiming(1, { duration: 200 }));
  };

  const pan = Gesture.Pan()
    .enabled(!isConfirmed && !isDisabled && width > 0)
    .onBegin(() => {
      if (isDone.value) return;
      quarter.value = 0;
      grip.value = withSpring(1.06, SNAP);
      runOnJS(grab)();
    })
    .onUpdate((e) => {
      if (isDone.value) return;
      x.value = Math.max(0, Math.min(e.translationX, travel));
      const passed = Math.floor((x.value / travel) * 4);
      if (passed > quarter.value) runOnJS(tick)();
      quarter.value = passed;
    })
    .onFinalize(() => {
      if (isDone.value) return;
      grip.value = withSpring(1, SNAP);
      if (x.value >= travel * ENOUGH) {
        finish();
        runOnJS(complete)();
        return;
      }
      if (x.value > 2) runOnJS(playUiSound)("slideBack");
      x.value = withSpring(0, TO_START);
    });

  const knobStyle = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }, { scale: grip.value }] }));
  const fillStyle = useAnimatedStyle(
    () => ({
      opacity: interpolate(x.value, [0, travel], [0.3, 1], "clamp"),
      transform: [{ translateX: x.value - travel }],
    }),
    [travel],
  );
  const labelStyle = useAnimatedStyle(() => {
    const progress = x.value / travel;
    return { opacity: Math.max(0, 1 - progress * 1.6), transform: [{ translateX: progress * 14 }] };
  }, [travel]);
  const confirmedStyle = useAnimatedStyle(() => ({
    opacity: done.value * (1 - working.value),
    transform: [{ translateY: (1 - done.value) * 6 - working.value * 6 }],
  }));
  const workingStyle = useAnimatedStyle(() => ({
    opacity: working.value,
    transform: [{ translateY: (1 - working.value) * 6 }],
  }));
  const arrowStyle = useAnimatedStyle(() => ({
    opacity: 1 - done.value,
    transform: [{ scale: 1 - done.value * 0.5 }],
  }));
  const checkStyle = useAnimatedStyle(() => ({
    opacity: done.value * (1 - working.value),
    transform: [{ scale: 0.4 + pop.value * 0.6 }],
  }));
  const spinnerStyle = useAnimatedStyle(() => ({ opacity: working.value }));

  return (
    <GestureDetector gesture={pan}>
      <View
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
        accessibilityRole="button"
        accessibilityLabel={text}
        accessibilityState={{ disabled: isDisabled }}
        accessibilityActions={[{ name: "activate" }]}
        onAccessibilityAction={() => {
          if (isDone.value || isDisabled) return;
          runOnUI(finish)();
          complete();
        }}
        className="rounded-full overflow-hidden justify-center bg-[#1A1A1A]"
        style={{ height: KNOB_BOX, opacity: isDisabled ? 0.45 : 1 }}
      >
        {width > 0 && <Animated.View style={[styles.fill, { width, backgroundColor: accent }, fillStyle]} />}

        <Animated.View pointerEvents="none" style={[styles.label, labelStyle]}>
          <Text numberOfLines={1} className="text-base leading-6 font-bold tracking-tight text-white/70">
            {text}
          </Text>
        </Animated.View>
        <Animated.View pointerEvents="none" style={[styles.label, confirmedStyle]}>
          <Text numberOfLines={1} className={DONE_TEXT}>
            {words.done}
          </Text>
        </Animated.View>
        <Animated.View pointerEvents="none" style={[styles.label, workingStyle]}>
          <Text numberOfLines={1} className={DONE_TEXT}>
            {words.working}
          </Text>
        </Animated.View>

        <Animated.View style={[styles.knob, knobStyle]}>
          <Animated.View style={[styles.face, arrowStyle]}>
            <ArrowRight size={22} color="#1A1A1A" strokeWidth={2.5} />
          </Animated.View>
          <Animated.View style={[styles.face, checkStyle]}>
            <Check size={24} color={accent} strokeWidth={3.5} />
          </Animated.View>
          <Animated.View style={[styles.face, spinnerStyle]}>
            {isConfirmed && (
              <LoopView from={{ rotate: 0 }} to={{ rotate: 360 }} duration={800}>
                <LoaderCircle size={26} color={accent} strokeWidth={3} />
              </LoopView>
            )}
          </Animated.View>
        </Animated.View>
      </View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  fill: { position: "absolute", left: 0, top: 0, bottom: 0, borderRadius: KNOB_BOX },
  label: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: KNOB_BOX,
  },
  knob: {
    position: "absolute",
    left: INSET,
    top: INSET,
    width: KNOB,
    height: KNOB,
    borderRadius: KNOB,
    backgroundColor: "#FFFFFF",
  },
  face: { ...StyleSheet.absoluteFillObject, alignItems: "center", justifyContent: "center" },
});
