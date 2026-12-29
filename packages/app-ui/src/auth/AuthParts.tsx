import React, { useRef, useState } from "react";
import { Animated, StyleSheet, Text, TextInput, View, type TextInputProps } from "react-native";
import { ArrowLeft, ChevronRight, Eye, EyeOff, LoadingSpinner, MotiView, Pressable } from "@repo/ui";
import { FocusRing, useFade } from "../ui/FocusRing";
import { useStepChange } from "./AuthShell";

const FOCUS_COLOR = "rgba(243,244,246,0.5)";
const BADGE_SHADOW = { boxShadow: "0 1px 2px rgba(0,0,0,0.05)" } as const;
const BUTTON_SHADOW = { boxShadow: "0 15px 40px rgba(0,0,0,0.15)" } as const;
const OTP_FOCUS = { boxShadow: "0 0 0 5px rgba(59,130,246,0.2)" } as const;
const OTP_ERROR = { boxShadow: "0 0 0 2px rgba(239,68,68,0.1)" } as const;
const OTP_FILLED = { boxShadow: "0 0 0 1px #F3F4F6, inset 0 0 20px rgba(0,0,0,0.06)" } as const;
const OTP_EMPTY = { boxShadow: "inset 0 0 20px rgba(0,0,0,0.06)" } as const;
/** framer-motion's default spring for `x` */
const STEP_SPRING = { type: "spring", stiffness: 500, damping: 25 } as const;

/** Slogan on the left, link to the other sheet on the right. */
export function AuthSheetHeader({
  action,
  onAction,
  slogan = "Eat Eatzy, eat easy!",
  className = "mb-8",
}: {
  action?: string;
  onAction?: () => void;
  slogan?: string;
  className?: string;
}) {
  return (
    <View className={`flex-row items-center justify-between gap-4 ${className}`}>
      <Text className="shrink text-gray-400 font-bold text-sm tracking-tight opacity-60">{slogan}</Text>
      {action ? (
        <Pressable
          onPress={onAction}
          hitSlop={16}
          accessibilityRole="button"
          className="flex-row items-center gap-1 active:scale-95"
        >
          <Text className="text-gray-900 font-black text-lg tracking-tighter">{action}</Text>
          <ChevronRight size={18} color="#111827" strokeWidth={2.7} />
        </Pressable>
      ) : null}
    </View>
  );
}

/** One step of a sheet; give it a `key` so that it slides in when the step changes. */
export function AuthStep({ children }: { children: React.ReactNode }) {
  useStepChange();
  return (
    <MotiView
      from={{ opacity: 0, translateX: 20 }}
      animate={{ opacity: 1, translateX: 0 }}
      transition={{ opacity: { type: "timing", duration: 300 }, translateX: STEP_SPRING }}
      className="gap-6"
    >
      {children}
    </MotiView>
  );
}

export function StepHeading({
  title,
  subtitle,
  onChangeEmail,
}: {
  title: string;
  subtitle: string;
  onChangeEmail?: () => void;
}) {
  return (
    <View className="mb-2">
      {onChangeEmail ? (
        <Pressable
          onPress={onChangeEmail}
          hitSlop={14}
          accessibilityRole="button"
          className="self-start flex-row items-center gap-1 mb-4 active:opacity-60"
        >
          <ArrowLeft size={12} color="#9CA3AF" />
          <Text className="text-gray-400 font-bold text-[10px] leading-[15px] uppercase tracking-widest">
            Change Email
          </Text>
        </Pressable>
      ) : null}
      <Text className="text-4xl font-black text-gray-900 tracking-tighter">{title}</Text>
      <Text className="text-gray-400 font-medium text-sm mt-2 italic">{subtitle}</Text>
    </View>
  );
}

export function FieldError({ children }: { children?: string }) {
  if (!children) return null;
  return <Text className="text-[10px] leading-[15px] text-red-500 font-bold ml-6 uppercase">{children}</Text>;
}

/** Round badge at the left end of a capsule. */
export function CapsuleBadge({ size, children }: { size: number; children: React.ReactNode }) {
  return (
    <View
      pointerEvents="none"
      className="absolute left-2 top-2 rounded-full bg-white border border-gray-100 items-center justify-center"
      style={[{ width: size, height: size }, BADGE_SHADOW]}
    >
      {children}
    </View>
  );
}

export interface AuthFieldProps extends Omit<TextInputProps, "className" | "style"> {
  icon: React.ReactNode;
  error?: string;
  /** Capsule height: 64 on the login sheet, 60 in the longer forms. */
  size?: 60 | 64;
  /** Password field with an eye button. */
  canReveal?: boolean;
  /** What the button of `canReveal` is called: to show the password, and to hide it. */
  revealLabels?: [string, string];
  inputRef?: React.RefObject<TextInput>;
}

export function AuthField({
  icon,
  error,
  size = 60,
  canReveal,
  revealLabels = ["Show password", "Hide password"],
  inputRef,
  secureTextEntry,
  onFocus,
  onBlur,
  ...props
}: AuthFieldProps) {
  const [isFocused, setIsFocused] = useState(false);
  const focus = useFade(isFocused);
  const [isRevealed, setIsRevealed] = useState(false);

  return (
    <View className="gap-2">
      <View className="rounded-full border border-transparent bg-gray-100" style={{ height: size }}>
        <Animated.View pointerEvents="none" style={[styles.focus, { opacity: focus }]} />
        <FocusRing isFocused={isFocused} radius={size / 2 + 1} color={FOCUS_COLOR} />
        <TextInput
          ref={inputRef}
          autoCapitalize="none"
          autoCorrect={false}
          placeholderTextColor="#D1D5DB"
          {...props}
          secureTextEntry={secureTextEntry && !isRevealed}
          onFocus={(e) => {
            setIsFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setIsFocused(false);
            onBlur?.(e);
          }}
          className={`flex-1 pl-16 text-base leading-5 font-bold text-gray-900 ${canReveal ? "pr-16" : "pr-4"} ${
            props.value ? "" : "italic"
          }`}
          style={styles.input}
        />
        <CapsuleBadge size={size === 64 ? 48 : 46}>{icon}</CapsuleBadge>
        {canReveal ? (
          <Pressable
            onPress={() => setIsRevealed((v) => !v)}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={revealLabels[isRevealed ? 1 : 0]}
            className="absolute right-4 top-0 bottom-0 w-10 items-center justify-center active:scale-95"
          >
            {isRevealed ? <EyeOff size={18} color="#9CA3AF" /> : <Eye size={18} color="#9CA3AF" />}
          </Pressable>
        ) : null}
      </View>
      <FieldError>{error}</FieldError>
    </View>
  );
}

export function AuthButton({
  label,
  loadingLabel,
  isLoading = false,
  disabled = false,
  hasArrow = true,
  onPress,
}: {
  label: string;
  loadingLabel?: string;
  isLoading?: boolean;
  disabled?: boolean;
  hasArrow?: boolean;
  onPress: () => void;
}) {
  const isOff = disabled || isLoading;
  return (
    <Pressable
      onPress={onPress}
      disabled={isOff}
      accessibilityRole="button"
      accessibilityLabel={label}
      className="w-full h-16 rounded-full active:scale-[0.98]"
      style={isOff ? undefined : BUTTON_SHADOW}
    >
      <MotiView
        animate={{ backgroundColor: isOff ? "#F3F4F6" : "#000000" }}
        transition={{ type: "timing", duration: 300 }}
        className="flex-1 rounded-full flex-row items-center justify-center gap-3"
      >
        {isLoading ? (
          <>
            <LoadingSpinner size={20} color="#000000" />
            <Text className="font-black text-sm text-black/60">{loadingLabel}</Text>
          </>
        ) : (
          <>
            <Text className={`font-black text-lg tracking-tight ${isOff ? "text-gray-300" : "text-white"}`}>
              {label}
            </Text>
            {hasArrow ? <ChevronRight size={20} strokeWidth={3} color={isOff ? "#D1D5DB" : "#FFFFFF"} /> : null}
          </>
        )}
      </MotiView>
    </Pressable>
  );
}

/** Six code boxes drawn over one hidden field, so pasting and SMS autofill work. */
export function OtpField({
  value,
  onChange,
  error,
}: {
  value: string;
  onChange: (code: string) => void;
  error?: string;
}) {
  const inputRef = useRef<TextInput>(null);
  const [isFocused, setIsFocused] = useState(false);
  const current = Math.min(value.length, 5);

  return (
    <View className="items-center self-stretch">
      <Pressable
        onPress={() => inputRef.current?.focus()}
        // As wide as the button below
        className="w-full max-w-[360px] flex-row justify-between"
      >
        {Array.from({ length: 6 }, (_, i) => {
          const digit = value[i];
          const isActive = isFocused && i === current;
          return (
            <MotiView
              key={i}
              from={{ opacity: 0, translateY: 10 }}
              animate={{ opacity: 1, translateY: 0 }}
              transition={{ type: "timing", duration: 500, delay: i * 50 }}
            >
              <View
                className={`w-[46px] h-[46px] rounded-[18px] items-center justify-center ${
                  error ? "bg-red-50" : isActive || digit ? "bg-white" : "bg-slate-50"
                }`}
                style={[
                  error ? OTP_ERROR : isActive ? OTP_FOCUS : digit ? OTP_FILLED : OTP_EMPTY,
                  isActive && !error && styles.activeBox,
                ]}
              >
                <Text
                  className={`text-2xl font-black ${error ? "text-red-500" : digit ? "text-black" : "text-gray-400"}`}
                >
                  {digit ?? "•"}
                </Text>
              </View>
            </MotiView>
          );
        })}
      </Pressable>
      <TextInput
        ref={inputRef}
        value={value}
        onChangeText={(text) => onChange(text.replace(/\D/g, "").slice(0, 6))}
        onFocus={() => setIsFocused(true)}
        onBlur={() => setIsFocused(false)}
        keyboardType="number-pad"
        autoComplete="sms-otp"
        textContentType="oneTimeCode"
        maxLength={6}
        caretHidden
        accessibilityLabel="Verification code"
        pointerEvents="none"
        style={styles.hiddenInput}
      />
      {error ? (
        <MotiView
          from={{ opacity: 0, translateY: -10 }}
          animate={{ opacity: 1, translateY: 0 }}
          transition={{ type: "timing", duration: 300 }}
        >
          <Text className="mt-4 text-[10px] leading-[15px] text-red-500 text-center font-bold uppercase tracking-widest">
            {error}
          </Text>
        </MotiView>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  input: { paddingVertical: 0 },
  focus: {
    position: "absolute",
    top: -1,
    left: -1,
    right: -1,
    bottom: -1,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "#F3F4F6",
    backgroundColor: "#fff",
  },
  activeBox: { transform: [{ scale: 1.05 }] },
  hiddenInput: { position: "absolute", left: 0, right: 0, top: 0, height: 46, opacity: 0 },
});
