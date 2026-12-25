import React, { useMemo, useState } from "react";
import { Pressable, RefreshControl, ScrollView, Text, View } from "react-native";
import Animated, {
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { formatVnd } from "@repo/lib";
import { AnimatePresence, ChevronLeft, MoreHorizontal, MotiText, X, haptic } from "@repo/ui";
import { sileo } from "@/components/DynamicIslandToast";
import { useCustomerWalletTransactions } from "../../hooks/useCustomerWalletTransactions";

type WalletAction = "TOPUP" | "WITHDRAW";

interface WalletManageViewProps {
  onBack: () => void;
  defaultType: WalletAction;
}

const MAX_LIMIT = 99999999;
const MIN_LIMIT = 10000;
const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "0", "000", "DELETE"] as const;
const LABELS: Record<WalletAction, string> = { TOPUP: "Top-up", WITHDRAW: "Withdraw" };

/** Full-screen amount keypad for top-up / withdraw with dynamic quick-amount chips. */
export default function WalletManageView({ onBack, defaultType }: WalletManageViewProps) {
  const insets = useSafeAreaInsets();
  const { wallet, refresh } = useCustomerWalletTransactions();
  const [activeType, setActiveType] = useState<WalletAction>(defaultType);
  const [amount, setAmount] = useState("0");
  const [isRefreshing, setIsRefreshing] = useState(false);

  const shake = useSharedValue(0);
  const alarm = useSharedValue(0);
  const amountStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: shake.value }],
    color: interpolateColor(alarm.value, [0, 1], ["#78C841", "#EF4444"]),
  }));

  const amountNumber = parseInt(amount, 10) || 0;
  const currentMax = activeType === "TOPUP" ? MAX_LIMIT : Math.floor(Math.min(MAX_LIMIT, wallet?.balance ?? 0));
  const canContinue = amountNumber >= MIN_LIMIT && amountNumber <= currentMax;
  const error =
    amountNumber > 0 && amountNumber < MIN_LIMIT
      ? "Minimum amount is 10.000đ"
      : amountNumber >= currentMax && wallet
        ? "Maximum limit reached"
        : null;

  // Suggest ×10^k multiples of what the user typed (same heuristic as web)
  const quickAmounts = useMemo(() => {
    if (amountNumber === 0) return [50000, 100000, 500000];
    let k = 0;
    while (amountNumber * Math.pow(10, k) < 10000 && k < 10) k++;
    return [amountNumber * 10 ** k, amountNumber * 10 ** (k + 1), amountNumber * 10 ** (k + 2)].filter(
      (v) => Math.floor(v).toString().length <= 8 && v > amountNumber && v <= currentMax,
    );
  }, [amountNumber, currentMax]);

  const switchTo = (type: WalletAction) => {
    setActiveType(type);
    setAmount("0");
  };

  const refuse = () => {
    const step = { duration: 100 };
    shake.value = withSequence(withTiming(-10, step), withTiming(10, step), withTiming(-10, step), withTiming(0, step));
    alarm.value = 1;
    alarm.value = withTiming(0, { duration: 400 });
  };

  const press = (key: (typeof KEYS)[number]) => {
    haptic.light();
    if (key === "DELETE") {
      setAmount((p) => (p.length > 1 ? p.slice(0, -1) : "0"));
      return;
    }
    if (key === "000" && amount === "0") return;
    const next = amount === "0" ? key : amount + key;
    if (parseInt(next, 10) > currentMax) refuse();
    else setAmount(next);
  };

  return (
    <View className="flex-1 bg-[#F7F7F7]" style={{ paddingTop: insets.top + 8 }}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ flexGrow: 1 }}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={async () => {
              setIsRefreshing(true);
              await refresh();
              setAmount("0");
              setIsRefreshing(false);
            }}
            tintColor="#78C841"
            colors={["#78C841"]}
          />
        }
      >
        {/* Header */}
        <View className="flex-row items-center justify-between px-2 h-14">
          <Pressable onPress={onBack} className="flex-row items-center gap-1.5 px-1 active:opacity-60">
            <ChevronLeft size={26} color="#1A1A1A" strokeWidth={2.5} />
            <Text className="text-[17px] font-extrabold text-[#1A1A1A] tracking-tight">{LABELS[activeType]}</Text>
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
        <View className="items-center mt-4 px-12">
          <View className="bg-gray-200/30 p-0.5 rounded-full flex-row w-full max-w-[280px]">
            {(Object.keys(LABELS) as WalletAction[]).map((type) => {
              const isOn = type === activeType;
              return (
                <Pressable
                  key={type}
                  onPress={() => switchTo(type)}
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

        {/* Amount */}
        <Text className="mt-8 px-6 text-center text-[14px] font-semibold text-gray-600">
          {activeType === "TOPUP" ? "Maximum " : "Balance: "}
          <Text className="font-extrabold text-[#1A1A1A]">{currentMax.toLocaleString("vi-VN")}đ</Text>
        </Text>
        <View className="mt-4 items-center">
          <View className="flex-row items-start">
            <Animated.Text className="text-[54px] font-bold leading-[60px] tracking-tight" style={amountStyle}>
              {amountNumber.toLocaleString("vi-VN")}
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
        <View className="mt-auto px-4 gap-4" style={{ paddingBottom: insets.bottom + 32 }}>
          <Pressable
            disabled={!canContinue}
            onPress={() =>
              sileo.info({
                title: LABELS[activeType],
                description: `${formatVnd(amountNumber)} — payment gateway will open here.`,
              })
            }
            className={`h-[55px] rounded-3xl items-center justify-center active:scale-[0.98] active:opacity-80 ${canContinue ? "bg-primary" : "bg-gray-200/30"}`}
            style={canContinue ? { boxShadow: "0 1px 3px rgba(59,130,246,0.1)" } : undefined}
          >
            <Text className={`text-[18px] font-bold tracking-tight ${canContinue ? "text-white" : "text-gray-300"}`}>
              Continue
            </Text>
          </Pressable>

          <View className="flex-row gap-2.5 px-0.5 h-[34px]">
            {quickAmounts.map((v) => (
              <Pressable
                key={v}
                onPress={() => setAmount(String(v))}
                className="flex-1 rounded-2xl bg-gray-200/30 items-center justify-center active:scale-[0.96] active:bg-gray-200"
              >
                <Text className="text-gray-700 font-extrabold text-[12px]">{v.toLocaleString("vi-VN")}</Text>
              </Pressable>
            ))}
          </View>

          <View className="flex-row flex-wrap w-full max-w-[320px] self-center gap-y-2">
            {KEYS.map((k) => (
              <Pressable
                key={k}
                onPress={() => press(k)}
                accessibilityLabel={k === "DELETE" ? "Delete" : k}
                style={{ width: "33.33%" }}
                className="h-[66px] items-center justify-center rounded-2xl active:scale-[0.96] active:bg-black/5"
              >
                {k === "DELETE" ? (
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
