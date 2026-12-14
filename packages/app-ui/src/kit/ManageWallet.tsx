import React, { useState } from "react";
import { ScrollView, Text, View } from "react-native";
import Animated, {
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AnimatePresence, ChevronLeft, MoreHorizontal, MotiText, X, haptic, Pressable } from "@repo/ui";
import { PullToRefresh } from "../ui/PullToRefresh";
import { usePageSide } from "../ui/wide";
import { LEAST, TOP_UP_MAX, suggest, typeKey } from "./amount";
import { thousands, vnd } from "./format";

/** Top up or withdraw. */
export type MoneyWay = "in" | "out";

interface ManageWalletProps {
  balance: number;
  /** Which of the two can be done; both by default. */
  ways?: readonly MoneyWay[];
  /** The one to begin with. */
  start?: MoneyWay;
  /** The smallest amount. */
  least?: number;
  onBack: () => void;
  /** Not a page of its own, but in a panel of one. */
  isPanel?: boolean;
  onRefresh: () => Promise<unknown>;
  onContinue: (way: MoneyWay, amount: number) => void;
}

const BOTH: readonly MoneyWay[] = ["in", "out"];
const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "0", "000", "delete"] as const;
const LABELS: Record<MoneyWay, string> = { in: "Top Up", out: "Withdraw" };

/** Page with a keypad to put money in or take it out, the same in all the apps with a wallet. */
export function ManageWallet({
  balance,
  ways = BOTH,
  start = ways[0] ?? "in",
  least = LEAST,
  onBack,
  isPanel = false,
  onRefresh,
  onContinue,
}: ManageWalletProps) {
  const insets = useSafeAreaInsets();
  const side = usePageSide(480, 0);
  const [way, setWay] = useState(start);
  const [amount, setAmount] = useState(0);

  const shake = useSharedValue(0);
  const alarm = useSharedValue(0);
  const amountStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: shake.value }],
    color: interpolateColor(alarm.value, [0, 1], ["#78C841", "#EF4444"]),
  }));

  const most = way === "in" ? TOP_UP_MAX : Math.max(0, Math.min(TOP_UP_MAX, Math.floor(balance)));
  const canContinue = amount >= least && amount <= most;
  const error =
    amount > 0 && amount < least
      ? `Minimum amount is ${vnd(least)}`
      : amount > 0 && amount === most
        ? "Maximum limit reached"
        : null;

  const refuse = () => {
    const step = { duration: 100 };
    shake.value = withSequence(withTiming(-10, step), withTiming(10, step), withTiming(-10, step), withTiming(0, step));
    alarm.value = 1;
    alarm.value = withTiming(0, { duration: 400 });
  };

  const press = (key: (typeof KEYS)[number]) => {
    haptic.light();
    const next = typeKey(amount, key, most);
    if (next === null) refuse();
    else setAmount(next);
  };

  return (
    <View
      className={`flex-1 ${isPanel ? "bg-white" : "bg-[#F7F7F7]"}`}
      style={{ paddingTop: isPanel ? 16 : insets.top + 8 }}
    >
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ flexGrow: 1, paddingHorizontal: side }}
        refreshControl={
          <PullToRefresh
            onRefresh={async () => {
              await onRefresh();
              setAmount(0);
            }}
            pullText="Pull to update balance"
            releaseText="Release to update"
            refreshingText="Updating..."
          />
        }
      >
        {/* Header */}
        <View className="flex-row items-center justify-between px-2 h-14">
          <Pressable onPress={onBack} className="flex-row items-center gap-1.5 px-1 active:opacity-60">
            <ChevronLeft size={26} color="#1A1A1A" strokeWidth={2.5} />
            <Text className="text-[17px] font-extrabold text-[#1A1A1A] tracking-tight">{LABELS[way]}</Text>
          </Pressable>
          <View className="flex-row items-center bg-gray-100/70 rounded-full p-1.5 gap-0.5">
            <View className="px-2.5 py-0.5">
              <MoreHorizontal size={18} color="#9CA3AF" />
            </View>
            <View className="w-px h-3 bg-gray-300 mx-0.5" />
            <Pressable
              onPress={onBack}
              accessibilityLabel="Close"
              hitSlop={8}
              className="px-2.5 py-0.5 active:opacity-60"
            >
              <X size={18} color="#374151" strokeWidth={3} />
            </Pressable>
          </View>
        </View>

        {/* Tabs */}
        {ways.length > 1 ? (
          <View className="items-center mt-4 px-12">
            <View className="bg-gray-200/30 p-0.5 rounded-full flex-row w-full max-w-[280px]">
              {ways.map((type) => {
                const isOn = type === way;
                return (
                  <Pressable
                    key={type}
                    onPress={() => {
                      setWay(type);
                      setAmount(0);
                    }}
                    className={`flex-1 h-[50px] rounded-full items-center justify-center border-2 ${isOn ? "bg-white border-primary" : "border-transparent"}`}
                    style={isOn ? { boxShadow: "0 1px 2px rgba(0,0,0,0.05)" } : undefined}
                  >
                    <Text className={`text-[15px] font-bold ${isOn ? "text-primary" : "text-gray-400"}`}>
                      {LABELS[type]}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        ) : null}

        {/* Amount */}
        <Text className="mt-8 px-6 text-center text-[14px] font-semibold text-gray-600">
          {way === "in" ? "Max: " : "Balance: "}
          <Text className="font-extrabold text-[#1A1A1A]">{vnd(most)}</Text>
        </Text>
        <View className="mt-4 items-center">
          <View className="flex-row items-start">
            <Animated.Text className="text-[54px] font-bold leading-[60px] tracking-tight" style={amountStyle}>
              {thousands(amount)}
            </Animated.Text>
            <Text className="text-xl font-bold text-gray-300 mt-1 ml-1">đ</Text>
          </View>
          <View className="h-6 mt-1">
            <AnimatePresence>
              {error ? (
                <MotiText
                  key={error}
                  from={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  transition={{ type: "timing", duration: 200 }}
                  className="text-red-500 text-[12px] font-bold"
                >
                  {error}
                </MotiText>
              ) : null}
            </AnimatePresence>
          </View>
        </View>

        {/* Keypad */}
        <View className="mt-auto px-4 gap-4" style={{ paddingBottom: isPanel ? 24 : insets.bottom + 32 }}>
          <Pressable
            disabled={!canContinue}
            onPress={() => onContinue(way, amount)}
            className={`h-[55px] rounded-3xl items-center justify-center active:scale-[0.98] active:opacity-80 ${canContinue ? "bg-primary" : "bg-gray-200/30"}`}
            style={canContinue ? { boxShadow: "0 1px 3px rgba(59,130,246,0.1)" } : undefined}
          >
            <Text className={`text-[18px] font-bold tracking-tight ${canContinue ? "text-white" : "text-gray-300"}`}>
              Continue
            </Text>
          </Pressable>

          <View className="flex-row gap-2.5 px-0.5 h-[34px]">
            {suggest(amount, most, least).map((v) => (
              <Pressable
                key={v}
                onPress={() => setAmount(v)}
                className="flex-1 rounded-2xl bg-gray-200/30 items-center justify-center active:scale-[0.96] active:bg-gray-200"
              >
                <Text className="text-gray-700 font-extrabold text-[12px]">{thousands(v)}</Text>
              </Pressable>
            ))}
          </View>

          <View className="flex-row flex-wrap w-full max-w-[320px] self-center gap-y-2">
            {KEYS.map((k) => (
              <Pressable
                key={k}
                onPress={() => press(k)}
                accessibilityLabel={k === "delete" ? "Delete" : k}
                style={{ width: "33.33%" }}
                className="h-[66px] items-center justify-center rounded-2xl active:scale-[0.96] active:bg-black/5"
              >
                {k === "delete" ? (
                  <View className="bg-primary w-12 h-8 rounded-full items-center justify-center">
                    <X size={16} color="#fff" strokeWidth={3.5} />
                  </View>
                ) : (
                  <Text
                    className={`font-extrabold text-gray-500 tracking-tight ${k === "000" ? "text-[24px]" : "text-[28px]"}`}
                  >
                    {k}
                  </Text>
                )}
              </Pressable>
            ))}
          </View>
        </View>
      </ScrollView>
    </View>
  );
}
