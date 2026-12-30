import React, { useRef, useState, type ReactNode } from "react";
import {
  Keyboard,
  StyleSheet,
  Text,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type ViewStyle,
} from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, { runOnJS, useAnimatedStyle, useSharedValue } from "react-native-reanimated";
import { getErrorMessage } from "@repo/lib";
import { DatePickerPopover, FocusRing, sileo, type Anchor } from "..";
import {
  CalendarDays,
  ImagePlus,
  ImageWithFallback,
  LoadingSpinner,
  Minus,
  Plus,
  Pressable,
  X,
  haptic,
  type LucideIcon,
} from "@repo/ui";
import { dateOf, thousands } from "./format";
import { pickImage } from "./pickImage";
import { Choice } from "./FilterSheet";

interface LabelledProps {
  label: string;
  isRequired?: boolean;
  /** What is wrong with the value, or else a hint. */
  error?: string;
  hint?: string;
}

/** Name of a field above it, and what there is to say about it below. */
export function Labelled({ label, isRequired, error, hint, children }: LabelledProps & { children: ReactNode }) {
  return (
    <View className="gap-1.5">
      <Text className="ml-1 text-[11px] font-bold uppercase text-gray-400">
        {label}
        {isRequired ? <Text className="text-red-500"> *</Text> : null}
      </Text>
      {children}
      {error || hint ? (
        <Text className={`ml-1 text-xs font-medium ${error ? "text-red-600" : "text-gray-400"}`}>{error || hint}</Text>
      ) : null}
    </View>
  );
}

interface RingedProps {
  /** Of the corners. */
  radius: number;
  className?: string;
  style?: StyleProp<ViewStyle>;
  /** Gives the input inside what it needs to tell that it is being typed in. */
  children: (focus: { onFocus: () => void; onBlur: () => void }) => ReactNode;
}

/** A box around an input, with the blue ring while somebody types in it. */
export function Ringed({ radius, className, style, children }: RingedProps) {
  const [isFocused, setIsFocused] = useState(false);
  return (
    <View className={className} style={[{ borderRadius: radius }, style]}>
      <FocusRing isFocused={isFocused} radius={radius} />
      {children({ onFocus: () => setIsFocused(true), onBlur: () => setIsFocused(false) })}
    </View>
  );
}

interface TextFieldProps extends LabelledProps, Omit<TextInputProps, "className" | "style"> {
  /** For what a page shows and this form changes, like the profile of a customer. */
  isDashed?: boolean;
  /** At the right end: `%`, `đ`. */
  unit?: string;
}

export function TextField({ label, isRequired, error, hint, unit, isDashed, ...input }: TextFieldProps) {
  const [isFocused, setIsFocused] = useState(false);
  const isOff = input.editable === false;
  return (
    <Labelled label={label} isRequired={isRequired} error={error} hint={hint}>
      <View>
        <FocusRing isFocused={isFocused} radius={24} />
        <View
          className={`flex-row items-center rounded-3xl px-5 ${isDashed ? "border-2" : "border"} ${
            isOff ? "bg-gray-100" : isDashed ? "bg-slate-50" : "bg-white"
          } ${error ? "border-red-300" : "border-gray-200"}`}
          style={isDashed ? styles.dashed : undefined}
        >
          <TextInput
            placeholderTextColor="#9CA3AF"
            accessibilityLabel={label}
            {...input}
            onFocus={(e) => {
              setIsFocused(true);
              input.onFocus?.(e);
            }}
            onBlur={(e) => {
              setIsFocused(false);
              input.onBlur?.(e);
            }}
            textAlignVertical={input.multiline ? "top" : "center"}
            className={`flex-1 text-[15px] font-bold ${isOff ? "text-gray-500" : "text-[#1A1A1A]"}`}
            style={input.multiline ? styles.area : styles.line}
          />
          {unit ? <Text className="pl-2 text-sm font-bold text-gray-400">{unit}</Text> : null}
        </View>
      </View>
    </Labelled>
  );
}

const digitsOf = (text: string) => Number(text.replace(/\D/g, "").slice(0, 12));

interface AmountFieldProps extends LabelledProps {
  value: number;
  onChange: (value: number) => void;
  unit?: string;
  placeholder?: string;
}

/** A whole number, with dots between the thousands as it is typed. */
export function AmountField({ value, onChange, unit = "đ", placeholder = "0", ...rest }: AmountFieldProps) {
  return (
    <TextField
      {...rest}
      value={value ? thousands(value) : ""}
      onChangeText={(text) => onChange(digitsOf(text))}
      placeholder={placeholder}
      keyboardType="number-pad"
      unit={unit}
    />
  );
}

/** A number that may have a decimal. Holds the text itself: `4,` is on its way to `4,5`. */
export function DecimalField({ value, onChange, ...rest }: Omit<AmountFieldProps, "placeholder">) {
  const [text, setText] = useState(() => String(value));
  const typed = Number(text.replace(",", "."));
  const shown = typed === value ? text : String(value);
  return (
    <TextField
      {...rest}
      value={shown}
      onChangeText={(next) => {
        const clean = next.replace(",", ".").replace(/[^\d.]/g, "");
        setText(clean);
        const number = Number(clean.replace(",", "."));
        if (!Number.isNaN(number)) onChange(number);
      }}
      keyboardType="decimal-pad"
    />
  );
}

interface ChoiceFieldProps<T extends string> extends LabelledProps {
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  disabled?: boolean;
}

/** One out of a few, all of them in view. */
export function ChoiceField<T extends string>({ options, value, onChange, disabled, ...rest }: ChoiceFieldProps<T>) {
  return (
    <Labelled {...rest}>
      <View className="flex-row flex-wrap gap-2">
        {options.map((option) => (
          <Choice
            key={option.value}
            label={option.label}
            isOn={option.value === value}
            disabled={disabled}
            onPress={() => onChange(option.value)}
          />
        ))}
      </View>
    </Labelled>
  );
}

interface ChoicesFieldProps<T extends string> extends LabelledProps {
  options: readonly { value: T; label: string }[];
  values: readonly T[];
  onChange: (values: T[]) => void;
}

/** Any number out of a few, all of them in view. */
export function ChoicesField<T extends string>({ options, values, onChange, ...rest }: ChoicesFieldProps<T>) {
  return (
    <Labelled {...rest}>
      <View className="flex-row flex-wrap gap-2">
        {options.map(({ value, label }) => {
          const isOn = values.includes(value);
          return (
            <Choice
              key={value}
              label={label}
              isOn={isOn}
              onPress={() => onChange(isOn ? values.filter((one) => one !== value) : [...values, value])}
            />
          );
        })}
      </View>
    </Labelled>
  );
}

interface StepperFieldProps extends LabelledProps {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
}

/** A small whole number with a button on each side. */
export function StepperField({ value, onChange, min = 0, max = 1e9, step = 1, ...rest }: StepperFieldProps) {
  const move = (by: number) => {
    haptic.light();
    onChange(Math.min(max, Math.max(min, value + by)));
  };
  const button = (Icon: LucideIcon, by: number, name: string) => (
    <Pressable
      onPress={() => move(by)}
      accessibilityLabel={`${name} ${rest.label}`}
      className="h-11 w-11 items-center justify-center rounded-full bg-gray-100 active:scale-90"
      style={styles.stepper}
    >
      <Icon size={18} color="#1A1A1A" strokeWidth={2.6} />
    </Pressable>
  );
  return (
    <Labelled {...rest}>
      <View className="flex-row items-center justify-between rounded-full border border-gray-200 bg-white p-1.5">
        {button(Minus, -step, "Decrease")}
        <TextInput
          value={String(value)}
          onChangeText={(text) => {
            const number = Number(text.replace(/[^\d-]/g, "").replace(/(?!^)-/g, ""));
            if (!Number.isNaN(number)) onChange(Math.min(max, number));
          }}
          onBlur={() => value < min && onChange(min)}
          keyboardType={min < 0 ? "numbers-and-punctuation" : "number-pad"}
          accessibilityLabel={rest.label}
          className="flex-1 text-center text-lg font-extrabold text-[#1A1A1A]"
          style={styles.number}
        />
        {button(Plus, step, "Increase")}
      </View>
    </Labelled>
  );
}

const KNOB = 28;

interface SliderFieldProps extends LabelledProps {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max: number;
  step: number;
  format: (value: number) => string;
}

/** From `min` to `max`. The knob follows the finger; the form hears of each step. */
export function SliderField({ value, onChange, min = 0, max, step, format, ...rest }: SliderFieldProps) {
  const width = useSharedValue(0);
  const dragged = useSharedValue(-1);
  const last = useRef(value);
  const report = (at: number) => {
    // Not 4.300000000000001
    const next = Number((min + Math.round((at * (max - min)) / step) * step).toFixed(4));
    if (next === last.current) return;
    last.current = next;
    haptic.selection();
    onChange(next);
  };
  last.current = value;
  const share = Math.min(1, Math.max(0, (value - min) / (max - min)));

  const follow = (x: number) => {
    "worklet";
    const at = Math.min(1, Math.max(0, (x - KNOB / 2) / Math.max(1, width.value - KNOB)));
    dragged.value = at;
    runOnJS(report)(at);
  };
  const pan = Gesture.Pan()
    .activeOffsetX([-6, 6])
    .failOffsetY([-14, 14])
    .onStart((e) => follow(e.x))
    .onUpdate((e) => follow(e.x))
    .onFinalize(() => {
      dragged.value = -1;
    });
  const tap = Gesture.Tap().onEnd((e) => {
    follow(e.x);
    dragged.value = -1;
  });

  const knob = useAnimatedStyle(() => ({
    transform: [{ translateX: (dragged.value >= 0 ? dragged.value : share) * Math.max(0, width.value - KNOB) }],
  }));
  const bar = useAnimatedStyle(() => ({
    width: (dragged.value >= 0 ? dragged.value : share) * Math.max(0, width.value - KNOB) + KNOB / 2,
  }));

  return (
    <Labelled {...rest}>
      <View className="rounded-3xl border border-gray-200 bg-white px-5 pb-2 pt-4">
        <Text className="font-anton text-2xl font-bold leading-[34px] text-[#1A1A1A]">{format(value)}</Text>
        <GestureDetector gesture={Gesture.Exclusive(pan, tap)}>
          <View
            className="h-12 justify-center"
            onLayout={(e) => {
              width.value = e.nativeEvent.layout.width;
            }}
            accessible
            accessibilityRole="adjustable"
            accessibilityLabel={rest.label}
            accessibilityValue={{ text: format(value) }}
            accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
            onAccessibilityAction={(e) =>
              onChange(Math.min(max, Math.max(min, value + (e.nativeEvent.actionName === "increment" ? step : -step))))
            }
          >
            <View className="h-2 rounded-full bg-gray-200" />
            <Animated.View style={[styles.bar, bar]} />
            <Animated.View style={[styles.knob, knob]} />
          </View>
        </GestureDetector>
        <View className="flex-row justify-between">
          <Text className="text-[11px] font-semibold text-gray-400">{format(min)}</Text>
          <Text className="text-[11px] font-semibold text-gray-400">{format(max)}</Text>
        </View>
      </View>
    </Labelled>
  );
}

interface DateFieldProps extends LabelledProps {
  /** `YYYY-MM-DD` */
  value: string;
  onChange: (value: string) => void;
  canClear?: boolean;
  /** Years after this one to choose from. */
  yearsAhead?: number;
  /** The year that opens while nothing is chosen, when that is not this one. */
  startYear?: number;
}

export function DateField({ value, onChange, canClear, yearsAhead, startYear, ...rest }: DateFieldProps) {
  const [anchor, setAnchor] = useState<Anchor | null>(null);
  const box = useRef<View>(null);
  return (
    <Labelled {...rest}>
      <View ref={box} collapsable={false}>
        <Pressable
          onPress={() => {
            Keyboard.dismiss();
            box.current?.measure((_x, _y, width, height, x, y) => setAnchor({ x, y, width, height }));
          }}
          accessibilityRole="button"
          accessibilityLabel={rest.label}
          className={`h-14 flex-row items-center gap-3 rounded-3xl border bg-white px-5 ${
            rest.error ? "border-red-300" : "border-gray-200"
          }`}
        >
          <CalendarDays size={18} color="#6B7280" />
          <Text className={`flex-1 text-[15px] font-bold ${value ? "text-[#1A1A1A]" : "text-gray-400"}`}>
            {dateOf(value, "Choose a date")}
          </Text>
          {canClear && value ? (
            <Pressable onPress={() => onChange("")} hitSlop={12} accessibilityLabel="Clear the date">
              <X size={16} color="#9CA3AF" />
            </Pressable>
          ) : null}
        </Pressable>
      </View>
      <DatePickerPopover
        anchor={anchor}
        value={value}
        onChange={onChange}
        onClose={() => setAnchor(null)}

        yearsAhead={yearsAhead}
        startYear={startYear}
      />
    </Labelled>
  );
}

interface DateTimeFieldProps extends LabelledProps {
  /** `YYYY-MM-DDTHH:mm`, in the time of the phone. */
  value: string;
  onChange: (value: string) => void;
}

/** A day, and next to it the time to type. */
export function DateTimeField({ value, onChange, label, ...rest }: DateTimeFieldProps) {
  const [day = "", time = "00:00"] = value.split("T");
  const [hour = "00", minute = "00"] = time.split(":");
  const part = (name: string, current: string, max: number, apply: (text: string) => void) => (
    <TimePart key={name} name={`${label}, ${name}`} value={current} max={max} onChange={apply} />
  );
  return (
    <View className="gap-2">
      <DateField
        label={label}
        value={day}
        onChange={(next) => onChange(`${next}T${hour}:${minute}`)}
        yearsAhead={5}
        {...rest}
      />
      <View className="flex-row items-center gap-2">
        {part("hour", hour, 23, (text) => onChange(`${day}T${text}:${minute}`))}
        <Text className="text-lg font-black text-gray-300">:</Text>
        {part("minute", minute, 59, (text) => onChange(`${day}T${hour}:${text}`))}
      </View>
    </View>
  );
}

function TimePart({
  name,
  value,
  max,
  onChange,
}: {
  name: string;
  value: string;
  max: number;
  onChange: (text: string) => void;
}) {
  // Two digits only go to the form when the typing is over: "0" on the way to "09" is not a time
  const [draft, setDraft] = useState<string | null>(null);
  const finish = () => {
    if (draft !== null) onChange(String(Math.min(max, Number(draft) || 0)).padStart(2, "0"));
    setDraft(null);
  };
  return (
    <TextInput
      value={draft ?? value}
      onFocus={() => setDraft(value)}
      onChangeText={(text) => {
        const digits = text.replace(/\D/g, "").slice(0, 2);
        setDraft(digits);
        if (digits.length === 2 && Number(digits) <= max) onChange(digits);
      }}
      onBlur={finish}
      selectTextOnFocus
      keyboardType="number-pad"
      maxLength={2}
      accessibilityLabel={name}
      className="h-12 flex-1 rounded-[18px] border border-gray-200 bg-white text-center text-[15px] font-bold text-gray-900"
      style={styles.number}
    />
  );
}

interface ImageFieldProps extends LabelledProps {
  uri?: string;
  onChange: (uri: string) => void;
  /** Width over height. */
  ratio?: number;
}

/** A picture from the phone. It is uploaded when the form is saved. */
export function ImageField({ uri, onChange, ratio = 1, ...rest }: ImageFieldProps) {
  const [isPreparing, setIsPreparing] = useState(false);
  const pick = async () => {
    // Else the page goes back to the field that was typed in, once the photos close
    Keyboard.dismiss();
    try {
      const picked = await pickImage(ratio, () => setIsPreparing(true));
      if (picked) onChange(picked);
    } catch (error) {
      sileo.error({ title: "Could not open the photo", description: getErrorMessage(error) });
    } finally {
      setIsPreparing(false);
    }
  };
  return (
    <Labelled {...rest}>
      <Pressable
        onPress={() => void pick()}
        disabled={isPreparing}
        accessibilityRole="button"
        accessibilityLabel={`${uri ? "Change" : "Choose"} ${rest.label}`}
        className={`w-full items-center justify-center overflow-hidden rounded-[24px] border border-dashed bg-white active:scale-[0.98] ${
          rest.error ? "border-red-300" : "border-gray-300"
        }`}
        style={{ aspectRatio: ratio }}
      >
        {isPreparing ? (
          <LoadingSpinner size={24} color="#9CA3AF" />
        ) : uri ? (
          <>
            <ImageWithFallback source={uri} placeholderMode="horizontal" containerClassName="w-full h-full" />
            <View className="absolute bottom-2 right-2 h-9 w-9 items-center justify-center rounded-xl bg-black/60">
              <ImagePlus size={16} color="#FFFFFF" />
            </View>
          </>
        ) : (
          <View className="items-center gap-2">
            <ImagePlus size={24} color="#9CA3AF" />
            <Text className="text-xs font-bold text-gray-400">Choose a photo</Text>
          </View>
        )}
      </Pressable>
    </Labelled>
  );
}

const styles = StyleSheet.create({
  dashed: { borderStyle: "dashed", boxShadow: "inset 0 0 20px rgba(0,0,0,0.03)" },
  line: { height: 54, paddingVertical: 0 },
  area: { minHeight: 112, paddingVertical: 14 },
  number: { paddingVertical: 0 },
  stepper: { boxShadow: "0 2px 6px rgba(0,0,0,0.06)" },
  bar: { position: "absolute", left: 0, height: 8, borderRadius: 4, backgroundColor: "#84CC16" },
  knob: {
    position: "absolute",
    left: 0,
    width: KNOB,
    height: KNOB,
    borderRadius: KNOB / 2,
    backgroundColor: "#1A1A1A",
    borderWidth: 4,
    borderColor: "#FFFFFF",
    boxShadow: "0 4px 10px rgba(0,0,0,0.18)",
  },
});
