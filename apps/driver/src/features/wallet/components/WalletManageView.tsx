import React, { useEffect, useMemo, useState } from "react";
import { Pressable, RefreshControl, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  AnimatePresence,
  ChevronLeft,
  MoreHorizontal,
  MotiView,
  X,
  haptic,
  toast,
} from "@repo/ui";
import { useMobileBackHandler } from "@/hooks/useMobileBackHandler";

interface WalletManageViewProps {
  balance: number;
  onBack: () => void;
  onRefresh?: () => Promise<void>;
  defaultType?: "TOPUP" | "WITHDRAW";
}

const KEYPAD_KEYS = [
  "1",
  "2",
  "3",
  "4",
  "5",
  "6",
  "7",
  "8",
  "9",
  "0",
  "000",
  "DELETE",
] as const;

const MAX_LIMIT = 99_999_999;
const MIN_LIMIT = 10_000;

export default function WalletManageView({
  balance,
  onBack,
  onRefresh,
  defaultType = "TOPUP",
}: WalletManageViewProps) {
  const insets = useSafeAreaInsets();
  useMobileBackHandler(true, onBack);

  const [activeType, setActiveType] = useState<"TOPUP" | "WITHDRAW">(defaultType);
  const [amount, setAmount] = useState<string>("0");
  const [shakeKey, setShakeKey] = useState(0);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    setAmount("0");
  }, [activeType]);

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      if (onRefresh) await onRefresh();
      setAmount("0");
    } finally {
      setRefreshing(false);
    }
  };

  const amountNumber = parseInt(amount, 10) || 0;
  const currentMax =
    activeType === "TOPUP" ? MAX_LIMIT : Math.floor(Math.min(MAX_LIMIT, balance));

  const quickAmounts = useMemo(() => {
    if (amountNumber === 0) return [50_000, 100_000, 500_000];

    let k = 0;
    while (amountNumber * Math.pow(10, k) < 10_000 && k < 10) {
      k++;
    }

    const results = [
      amountNumber * Math.pow(10, k),
      amountNumber * Math.pow(10, k + 1),
      amountNumber * Math.pow(10, k + 2),
    ];

    return results.filter(
      (val) =>
        Math.floor(val).toString().length <= 8 &&
        val > amountNumber &&
        val <= currentMax
    );
  }, [amountNumber, currentMax]);

  const handleKeyPress = (key: (typeof KEYPAD_KEYS)[number]) => {
    haptic.selection();
    if (key === "DELETE") {
      setAmount((prev) => (prev.length > 1 ? prev.slice(0, -1) : "0"));
      return;
    }

    let nextAmountStr = amount;
    if (key === "000") {
      if (amount === "0") return;
      nextAmountStr = `${amount}000`;
    } else {
      nextAmountStr = amount === "0" ? key : `${amount}${key}`;
    }

    const nextAmountNum = parseInt(nextAmountStr, 10);
    if (nextAmountNum > currentMax) {
      haptic.warning();
      setShakeKey((prev) => prev + 1);
      return;
    }

    setAmount(nextAmountStr);
  };

  const canContinue = amountNumber >= MIN_LIMIT && amountNumber <= currentMax;

  const handleContinue = () => {
    if (!canContinue) return;
    haptic.medium();
    toast.info("Tính năng đang ở chế độ demo", {
      description:
        activeType === "TOPUP"
          ? "Nạp tiền trực tiếp hiện chưa được mở trên hệ thống."
          : "Yêu cầu rút tiền hiện chỉ hỗ trợ xử lý từ quản trị viên.",
    });
  };

  return (
    <MotiView
      key="wallet-manage-view"
      from={{ translateX: 480 }}
      animate={{ translateX: 0 }}
      exit={{ translateX: 480 }}
      transition={{ type: "spring", damping: 25, stiffness: 180, mass: 0.8 }}
      className="absolute inset-0 z-50 bg-[#F7F7F7]"
    >
      <ScrollView
        className="flex-1"
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            progressViewOffset={insets.top}
            tintColor="#78C841"
            colors={["#78C841"]}
          />
        }
        contentContainerStyle={{
          flexGrow: 1,
          paddingTop: insets.top + 8,
          paddingBottom: Math.max(insets.bottom, 16) + 16,
        }}
      >
        {/* Header */}
        <View className="flex-row items-center justify-between px-3 h-14">
          <Pressable
            onPress={() => {
              haptic.selection();
              onBack();
            }}
            className="flex-row items-center gap-1.5 px-1 active:opacity-70"
          >
            <ChevronLeft size={26} color="#1A1A1A" strokeWidth={2.5} />
            <Text className="text-[17px] font-extrabold text-[#1A1A1A] tracking-tight">
              {activeType === "TOPUP" ? "Top Up" : "Withdraw"}
            </Text>
          </Pressable>

          <View className="flex-row items-center bg-gray-200/60 rounded-full px-1.5 py-1.5 gap-0.5">
            <View className="px-2.5 py-0.5">
              <MoreHorizontal size={18} color="#9CA3AF" />
            </View>
            <View className="w-[1px] h-3 bg-gray-300 mx-0.5" />
            <Pressable
              onPress={onBack}
              className="px-2.5 py-0.5 active:opacity-60"
            >
              <X size={18} color="#374151" strokeWidth={3} />
            </Pressable>
          </View>
        </View>

        {/* Segmented Tabs */}
        <View className="items-center mt-4 px-12">
          <View className="bg-gray-200/40 p-1 rounded-full flex-row items-center w-full max-w-[280px]">
            <Pressable
              onPress={() => {
                haptic.selection();
                setActiveType("TOPUP");
              }}
              className={`flex-1 py-3 rounded-full items-center ${
                activeType === "TOPUP"
                  ? "bg-white border-2 border-primary"
                  : ""
              }`}
            >
              <Text
                className={`text-[15px] font-bold ${
                  activeType === "TOPUP" ? "text-primary" : "text-gray-400"
                }`}
              >
                Top Up
              </Text>
            </Pressable>
            <Pressable
              onPress={() => {
                haptic.selection();
                setActiveType("WITHDRAW");
              }}
              className={`flex-1 py-3 rounded-full items-center ${
                activeType === "WITHDRAW"
                  ? "bg-white border-2 border-primary"
                  : ""
              }`}
            >
              <Text
                className={`text-[15px] font-bold ${
                  activeType === "WITHDRAW" ? "text-primary" : "text-gray-400"
                }`}
              >
                Withdraw
              </Text>
            </Pressable>
          </View>
        </View>

        {/* Info Label */}
        <View className="mt-8 px-6 items-center">
          <Text className="text-[14px] font-semibold text-gray-600">
            {activeType === "TOPUP" ? "Max: " : "Balance: "}
            <Text className="font-extrabold text-[#1A1A1A]">
              {currentMax.toLocaleString("vi-VN")}đ
            </Text>
          </Text>
        </View>

        {/* Amount Display */}
        <View className="mt-4 items-center">
          <MotiView
            key={`shake-${shakeKey}`}
            from={{ translateX: shakeKey > 0 ? -8 : 0 }}
            animate={{ translateX: 0 }}
            transition={{ type: "spring", damping: 8, stiffness: 320 }}
            className="flex-row items-start"
          >
            <Text
              className={`text-[52px] font-bold tracking-tight ${
                amountNumber >= currentMax && amountNumber > 0
                  ? "text-red-500"
                  : "text-primary"
              }`}
              style={{ lineHeight: 58 }}
            >
              {amountNumber.toLocaleString("vi-VN")}
            </Text>
            <Text className="text-xl font-bold text-gray-300 mt-1 ml-1">đ</Text>
          </MotiView>

          <View className="h-6 mt-2 justify-center">
            <AnimatePresence>
              {amountNumber > 0 && amountNumber < MIN_LIMIT && (
                <MotiView
                  key="min-error"
                  from={{ opacity: 0, scale: 0.92 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.92 }}
                >
                  <Text className="text-red-500 text-[12px] font-bold">
                    Minimum amount is 10.000đ
                  </Text>
                </MotiView>
              )}
              {amountNumber >= currentMax && currentMax > 0 && (
                <MotiView
                  key="max-error"
                  from={{ opacity: 0, scale: 0.92 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.92 }}
                >
                  <Text className="text-red-500 text-[12px] font-bold">
                    Maximum limit reached
                  </Text>
                </MotiView>
              )}
            </AnimatePresence>
          </View>
        </View>

        {/* Keypad Area */}
        <View className="mt-auto px-4 pt-6 gap-4">
          <Pressable
            disabled={!canContinue}
            onPress={handleContinue}
            className={`w-full py-4 rounded-3xl items-center active:scale-[0.98] ${
              canContinue ? "bg-primary" : "bg-gray-200/60"
            }`}
          >
            <Text
              className={`text-[18px] font-bold tracking-tight ${
                canContinue ? "text-white" : "text-gray-400"
              }`}
            >
              Continue
            </Text>
          </Pressable>

          {/* Dynamic Quick Amounts */}
          {quickAmounts.length > 0 && (
            <View className="flex-row gap-2.5 px-0.5">
              {quickAmounts.map((amt) => (
                <Pressable
                  key={amt}
                  onPress={() => {
                    haptic.selection();
                    setAmount(amt.toString());
                  }}
                  className="flex-1 py-2.5 rounded-2xl bg-gray-200/50 items-center active:bg-gray-300/60"
                >
                  <Text className="text-gray-700 font-extrabold text-[12px]">
                    {amt.toLocaleString("vi-VN")}
                  </Text>
                </Pressable>
              ))}
            </View>
          )}

          {/* 3x4 Numeric Keypad */}
          <View className="flex-row flex-wrap w-full max-w-[320px] self-center">
            {KEYPAD_KEYS.map((key) => (
              <Pressable
                key={key}
                onPress={() => handleKeyPress(key)}
                className="w-1/3 items-center justify-center py-3.5 rounded-2xl active:bg-black/5"
              >
                {key === "DELETE" ? (
                  <View className="bg-primary w-12 h-8 rounded-full items-center justify-center">
                    <X size={16} color="#FFFFFF" strokeWidth={3.5} />
                  </View>
                ) : (
                  <Text className="text-[28px] font-extrabold text-gray-500 tracking-tight">
                    {key}
                  </Text>
                )}
              </Pressable>
            ))}
          </View>
        </View>
      </ScrollView>
    </MotiView>
  );
}
