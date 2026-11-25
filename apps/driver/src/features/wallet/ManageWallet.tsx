import React, { useState } from "react";
import { Text, View } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { sileo } from "@repo/app-ui";
import { Button, Segmented, thousands, vnd } from "@repo/app-ui/kit";
import { ChevronLeft, Pressable, X, haptic } from "@repo/ui";
import { LEAST, TOP_UP_MAX, suggest, typeKey } from "./wallet";

const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "0", "000", "delete"];
const SHAKE = [-10, 10, -10, 10, 0];

type Way = "in" | "out";

/** Page with a keypad to put money in or take it out. */
export function ManageWallet({ balance, onBack }: { balance: number; onBack: () => void }) {
  const insets = useSafeAreaInsets();
  const [way, setWay] = useState<Way>("in");
  const [amount, setAmount] = useState(0);
  const most = way === "in" ? TOP_UP_MAX : Math.max(0, Math.min(TOP_UP_MAX, Math.floor(balance)));

  const shift = useSharedValue(0);
  const shake = useAnimatedStyle(() => ({ transform: [{ translateX: shift.value }] }));
  const [isTooMuch, setIsTooMuch] = useState(false);
  const press = (key: string) => {
    const next = typeKey(amount, key, most);
    setIsTooMuch(next === null);
    if (next !== null) return setAmount(next);
    haptic.error();
    shift.value = withSequence(...SHAKE.map((to) => withTiming(to, { duration: 80 })));
  };

  const issue =
    amount > 0 && amount < LEAST
      ? `Minimum amount is ${vnd(LEAST)}`
      : isTooMuch || (amount > 0 && amount === most)
        ? "Maximum limit reached"
        : "";

  return (
    <View className="flex-1 bg-[#F7F7F7]" style={{ paddingTop: insets.top + 8, paddingBottom: insets.bottom + 20 }}>
      <View className="flex-row items-center justify-between px-4">
        <Pressable
          onPress={onBack}
          accessibilityRole="button"
          className="flex-row items-center gap-1 active:opacity-60"
        >
          <ChevronLeft size={26} color="#1A1A1A" strokeWidth={2.5} />
          <Text className="text-xl font-bold tracking-tight text-[#1A1A1A]">
            {way === "in" ? "Top up" : "Withdraw"}
          </Text>
        </Pressable>
      </View>

      <View className="mt-5 px-4">
        <Segmented<Way>
          segments={[
            { id: "in", label: "Top up" },
            { id: "out", label: "Withdraw" },
          ]}
          value={way}
          onChange={(next) => {
            setWay(next);
            setAmount(0);
            setIsTooMuch(false);
          }}
        />
        <View className="mt-4 self-center rounded-full bg-gray-200/50 px-4 py-2">
          <Text className="text-[13px] font-medium text-gray-500">
            {way === "in" ? "Max: " : "Balance: "}
            <Text className="font-extrabold text-[#1A1A1A]">{vnd(most)}</Text>
          </Text>
        </View>
      </View>

      <View className="flex-1 items-center justify-center">
        <Animated.View className="flex-row items-start" style={shake}>
          <Text
            accessibilityLiveRegion="polite"
            className={`text-[54px] font-bold leading-[64px] tracking-tight ${isTooMuch ? "text-red-500" : "text-primary"}`}
          >
            {thousands(amount)}
          </Text>
          <Text className="ml-1 mt-2 text-xl font-bold text-gray-300">đ</Text>
        </Animated.View>
        <Text className="mt-1 h-5 text-xs font-bold text-red-500">{issue}</Text>
      </View>

      <View className="gap-4 px-4">
        <Button
          isWide={false}
          label="Continue"
          disabled={amount < LEAST || amount > most}
          onPress={() =>
            sileo.info({
              title: "Not available yet",
              description: `${way === "in" ? "Top-ups" : "Withdrawals"} in the app are on their way. Nothing was charged.`,
            })
          }
        />
        <View className="h-9 flex-row gap-2.5">
          {suggest(amount, most).map((value) => (
            <Pressable
              key={value}
              onPress={() => {
                setAmount(value);
                setIsTooMuch(false);
              }}
              accessibilityRole="button"
              className="flex-1 items-center justify-center rounded-2xl bg-gray-200/50 active:scale-95"
            >
              <Text className="text-xs font-extrabold text-gray-700">{thousands(value)}</Text>
            </Pressable>
          ))}
        </View>
        <View className="w-full max-w-[340px] flex-row flex-wrap self-center">
          {KEYS.map((key) => (
            <Pressable
              key={key}
              onPress={() => press(key)}
              accessibilityRole="button"
              accessibilityLabel={key}
              className="h-[60px] w-1/3 items-center justify-center rounded-2xl active:scale-90"
            >
              {key === "delete" ? (
                <View className="h-8 w-12 items-center justify-center rounded-full bg-primary">
                  <X size={16} color="#FFFFFF" strokeWidth={3.5} />
                </View>
              ) : (
                <Text className="text-[28px] font-extrabold tracking-tight text-gray-500">{key}</Text>
              )}
            </Pressable>
          ))}
        </View>
      </View>
    </View>
  );
}
