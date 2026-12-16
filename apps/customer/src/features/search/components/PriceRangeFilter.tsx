import React, { useEffect, useState } from "react";
import { Animated as NativeAnimated, StyleSheet, Text, TextInput, View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  type SharedValue,
} from "react-native-reanimated";
import { LinearGradient } from "expo-linear-gradient";
import { useFade, useIsTablet } from "@repo/app-ui";

type Range = [number, number];

interface PriceRangeFilterProps {
  min: number;
  max: number;
  step: number;
  value: Range;
  onChange: (value: Range) => void;
}

const TOUCH = 40;
const THUMB_SHADOW = {
  boxShadow: "0 0 0 4px #FFFFFF, 0 10px 15px -3px rgba(0,0,0,0.1), 0 4px 6px -4px rgba(0,0,0,0.1)",
} as const;
const format = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ".");

/** Price slider with two thumbs and matching number fields (web `PremiumPriceRangeFilter`). */
export default function PriceRangeFilter({ min, max, step, value, onChange }: PriceRangeFilterProps) {
  const isTablet = useIsTablet();
  const numbers = `${isTablet ? "text-3xl" : "text-xl"} font-bold text-[#1A1A1A] tracking-tighter`;
  // Follows the finger here; the sheet only hears about it on release
  const [range, setRange] = useState<Range>(value);
  const width = useSharedValue(0);
  const low = useSharedValue((value[0] - min) / (max - min));
  const high = useSharedValue((value[1] - min) / (max - min));

  useEffect(() => {
    setRange(value);
    low.value = (value[0] - min) / (max - min);
    high.value = (value[1] - min) / (max - min);
  }, [value, min, max, low, high]);

  const barStyle = useAnimatedStyle(() => ({
    left: low.value * width.value,
    width: Math.max(0, (high.value - low.value) * width.value),
  }));

  const show = (index: 0 | 1, price: number) =>
    setRange((r) => (r[index] === price ? r : index === 0 ? [price, r[1]] : [r[0], price]));
  const commit = (from: number, to: number) => onChange([from, to]);

  const typeIn = (index: 0 | 1, text: string) => show(index, parseInt(text.replace(/\D/g, ""), 10) || 0);
  const finishTyping = () => {
    const a = Math.min(Math.max(range[0], min), max);
    const b = Math.min(Math.max(range[1], min), max);
    onChange(a <= b ? [a, b] : [b, a]);
  };

  return (
    <View>
      <View className={isTablet ? "mb-6 flex-row items-end justify-between" : "mb-1"}>
        <View>
          <Text className="text-[10px] leading-[15px] font-black text-gray-400 uppercase tracking-[2px] mb-1">
            Selected range
          </Text>
          <View className={`flex-row flex-wrap items-baseline ${isTablet ? "gap-2" : "gap-1"}`}>
            <Text className={numbers}>{format(range[0])}</Text>
            <Text className="text-base text-gray-200 font-bold">/</Text>
            <Text className={numbers}>{format(range[1])}</Text>
            <Text className={`${isTablet ? "text-sm" : "text-xs"} font-black text-gray-400 ml-1`}>VND</Text>
          </View>
        </View>
        {isTablet ? (
          <View className="rounded-full border border-lime-100 bg-lime-50 px-3 py-1.5">
            <Text className="text-[10px] font-bold uppercase leading-[15px] tracking-wider text-lime-700">
              Flexible Search
            </Text>
          </View>
        ) : null}
      </View>

      {/* Far enough from the screen edge not to set off Android's back gesture */}
      <View className="h-20 justify-center mb-8 px-7">
        <View className="h-2" onLayout={(e) => (width.value = e.nativeEvent.layout.width)}>
          <View className="absolute inset-0 bg-gray-100 rounded-full" />
          <Animated.View style={[styles.bar, barStyle]}>
            <LinearGradient
              colors={["#A3E635", "#84CC16"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.barFill}
            />
          </Animated.View>

          <View className="absolute -bottom-8 left-0 right-0 flex-row justify-between px-1">
            {["Min", "25%", "50%", "75%", "Max"].map((label) => (
              <View key={label} className="items-center">
                <View className="w-1 h-1 rounded-full bg-gray-200 mb-2" />
                <Text className="text-[9px] leading-[13.5px] font-bold text-gray-400 uppercase tracking-tighter">
                  {label}
                </Text>
              </View>
            ))}
          </View>

          {([0, 1] as const).map((i) => (
            <Thumb
              key={i}
              index={i}
              low={low}
              high={high}
              width={width}
              min={min}
              max={max}
              step={step}
              label={format(range[i])}
              onShow={show}
              onCommit={commit}
            />
          ))}
        </View>
      </View>

      <View className={`flex-row ${isTablet ? "gap-6 pt-4" : "gap-2"}`}>
        {([0, 1] as const).map((i) => (
          <View key={i} className={`flex-1 ${isTablet ? "gap-3" : "gap-1"}`}>
            <Text className="text-[10px] leading-[15px] font-bold text-gray-400 uppercase tracking-widest ml-1">
              {i === 0 ? "Minimum" : "Maximum"}
            </Text>
            <PriceInput value={format(range[i])} onChangeText={(t) => typeIn(i, t)} onBlur={finishTyping} />
          </View>
        ))}
      </View>
    </View>
  );
}

function PriceInput({
  value,
  onChangeText,
  onBlur,
}: {
  value: string;
  onChangeText: (text: string) => void;
  onBlur: () => void;
}) {
  const [isFocused, setIsFocused] = useState(false);
  const focus = useFade(isFocused);
  const isTablet = useIsTablet();
  return (
    <View
      className={`${isTablet ? "h-[72px] rounded-2xl" : "h-11 rounded-xl"} border-2 border-transparent bg-gray-50 justify-center`}
    >
      <NativeAnimated.View
        pointerEvents="none"
        style={[styles.focus, { opacity: focus, borderRadius: isTablet ? 16 : 12 }]}
      />
      <Text className={`absolute text-gray-300 font-bold ${isTablet ? "left-5 text-lg" : "left-3 text-sm"}`}>₫</Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        onFocus={() => setIsFocused(true)}
        onBlur={() => {
          setIsFocused(false);
          onBlur();
        }}
        keyboardType="number-pad"
        className={`flex-1 ${isTablet ? "pl-12 pr-6 text-xl leading-[26px]" : "pl-8 pr-3 text-sm leading-[17px]"} font-bold tracking-tight text-[#1A1A1A]`}
        style={styles.input}
      />
    </View>
  );
}

interface ThumbProps {
  index: 0 | 1;
  low: SharedValue<number>;
  high: SharedValue<number>;
  width: SharedValue<number>;
  min: number;
  max: number;
  step: number;
  label: string;
  onShow: (index: 0 | 1, price: number) => void;
  onCommit: (from: number, to: number) => void;
}

function Thumb({ index, low, high, width, min, max, step, label, onShow, onCommit }: ThumbProps) {
  const position = index === 0 ? low : high;
  const start = useSharedValue(0);
  const pressed = useSharedValue(0);
  const span = max - min;

  const pan = Gesture.Pan()
    .hitSlop(6)
    .activeOffsetX([-2, 2])
    .failOffsetY([-14, 14])
    .onBegin(() => {
      start.value = position.value;
      pressed.value = withSpring(1, { stiffness: 300, damping: 20 });
    })
    .onUpdate((e) => {
      if (!width.value) return;
      const raw = min + Math.min(1, Math.max(0, start.value + e.translationX / width.value)) * span;
      const price = Math.min(max, Math.max(min, Math.round(raw / step) * step));
      const gap = 0.02;
      const next = (price - min) / span;
      position.value = index === 0 ? Math.min(next, high.value - gap) : Math.max(next, low.value + gap);
      runOnJS(onShow)(index, min + position.value * span);
    })
    .onFinalize((_e, isDone) => {
      pressed.value = withSpring(0, { stiffness: 300, damping: 20 });
      if (isDone) runOnJS(onCommit)(min + low.value * span, min + high.value * span);
    });

  const thumbStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: position.value * width.value - TOUCH / 2 }, { scale: 1 + pressed.value * 0.2 }],
  }));
  const tipStyle = useAnimatedStyle(() => ({
    opacity: pressed.value,
    transform: [{ translateY: 10 - pressed.value * 55 }],
  }));

  return (
    <GestureDetector gesture={pan}>
      <Animated.View style={[styles.thumb, thumbStyle]}>
        <View className="w-6 h-6 bg-white border-4 border-lime-500 rounded-full" style={THUMB_SHADOW} />
        <Animated.View style={[styles.tip, tipStyle]} pointerEvents="none">
          <View className="px-3 py-1.5 bg-[#1A1A1A] rounded-lg">
            <Text className="text-white text-[10px] leading-[15px] font-black" numberOfLines={1}>
              {label}
            </Text>
          </View>
          <View style={styles.tipArrow} />
        </Animated.View>
      </Animated.View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  focus: {
    position: "absolute",
    top: -2,
    left: -2,
    right: -2,
    bottom: -2,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: "#84CC16",
    backgroundColor: "#fff",
    boxShadow: "0 0 0 4px rgba(132,204,22,0.1)",
  },
  bar: {
    position: "absolute",
    top: 0,
    bottom: 0,
    borderRadius: 999,
    boxShadow: "0 0 20px rgba(132,204,22,0.3)",
  },
  barFill: { flex: 1, borderRadius: 999 },
  thumb: {
    position: "absolute",
    left: 0,
    top: 4 - TOUCH / 2,
    width: TOUCH,
    height: TOUCH,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 20,
  },
  tip: { position: "absolute", width: 100, alignItems: "center" },
  tipArrow: {
    width: 0,
    height: 0,
    borderLeftWidth: 8,
    borderRightWidth: 8,
    borderTopWidth: 8,
    borderLeftColor: "transparent",
    borderRightColor: "transparent",
    borderTopColor: "#1A1A1A",
  },
  input: { paddingVertical: 0 },
});
