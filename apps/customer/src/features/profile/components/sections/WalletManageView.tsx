import React, { useEffect, useMemo, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";
import { formatVnd } from "@repo/lib";
import { ChevronLeft, Delete, MotiView } from "@repo/ui";
import { sileo } from "@/components/DynamicIslandToast";
import { useCustomerWalletTransactions } from "../../hooks/useCustomerWalletTransactions";

interface WalletManageViewProps {
  balance?: number;
  onBack: () => void;
  defaultType?: "TOPUP" | "WITHDRAW";
}

const MAX_LIMIT = 99999999;
const MIN_LIMIT = 10000;
const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "000", "0", "DELETE"] as const;

/** Full-screen amount keypad for top-up / withdraw with dynamic quick-amount chips. */
export default function WalletManageView({ balance: propBalance, onBack, defaultType = "TOPUP" }: WalletManageViewProps) {
  const insets = useSafeAreaInsets();
  const { wallet } = useCustomerWalletTransactions();
  const balance = wallet?.balance ?? propBalance ?? 0;
  const [activeType, setActiveType] = useState<"TOPUP" | "WITHDRAW">(defaultType);
  const [amount, setAmount] = useState("0");
  const [shake, setShake] = useState(0);

  useEffect(() => setAmount("0"), [activeType]);

  const amountNumber = parseInt(amount, 10) || 0;
  const currentMax = activeType === "TOPUP" ? MAX_LIMIT : Math.floor(Math.min(MAX_LIMIT, balance));
  const canContinue = amountNumber >= MIN_LIMIT && amountNumber <= currentMax;

  // Suggest ×10^k multiples of what the user typed (same heuristic as web)
  const quickAmounts = useMemo(() => {
    if (amountNumber === 0) return [50000, 100000, 500000];
    let k = 0;
    while (amountNumber * Math.pow(10, k) < 10000 && k < 10) k++;
    return [amountNumber * 10 ** k, amountNumber * 10 ** (k + 1), amountNumber * 10 ** (k + 2)].filter(
      (v) => Math.floor(v).toString().length <= 8 && v > amountNumber && v <= currentMax
    );
  }, [amountNumber, currentMax]);

  const press = (key: (typeof KEYS)[number]) => {
    void Haptics.selectionAsync();
    if (key === "DELETE") {
      setAmount((p) => (p.length > 1 ? p.slice(0, -1) : "0"));
      return;
    }
    if (key === "000" && amount === "0") return;
    const next = key === "000" ? amount + "000" : amount === "0" ? key : amount + key;
    if (parseInt(next, 10) > currentMax) {
      setShake((s) => s + 1);
      return;
    }
    setAmount(next);
  };

  return (
    <View className="flex-1 bg-[#F7F7F7]" style={{ paddingTop: insets.top + 8 }}>
      <View className="flex-row items-center px-3 pb-2">
        <Pressable onPress={onBack} className="w-10 h-10 rounded-full bg-white border border-gray-100 items-center justify-center active:scale-90">
          <ChevronLeft size={22} color="#374151" />
        </Pressable>
        <View className="flex-1 flex-row justify-center">
          <View className="flex-row bg-gray-200/70 rounded-full p-1">
            {(["TOPUP", "WITHDRAW"] as const).map((t) => (
              <Pressable
                key={t}
                onPress={() => setActiveType(t)}
                className={`px-5 py-2 rounded-full ${activeType === t ? "bg-white" : ""}`}
              >
                <Text className={`text-sm font-bold ${activeType === t ? "text-[#1A1A1A]" : "text-gray-500"}`}>
                  {t === "TOPUP" ? "Top-up" : "Withdraw"}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>
        <View className="w-10" />
      </View>

      <View className="flex-1 justify-between px-4">
        <View className="items-center pt-10 gap-2">
          <Text className="text-xs font-bold text-gray-400 uppercase tracking-widest">
            {activeType === "TOPUP" ? "Amount to top up" : "Amount to withdraw"}
          </Text>
          <MotiView
            key={shake}
            from={{ translateX: shake ? -10 : 0 }}
            animate={{ translateX: 0 }}
            transition={{ type: "spring", damping: 4, stiffness: 400 }}
          >
            <Text className="font-anton text-6xl text-[#1A1A1A]">{amountNumber.toLocaleString("vi-VN")}</Text>
          </MotiView>
          <Text className="text-sm font-medium text-gray-400">
            Available: <Text className="font-bold text-gray-600">{formatVnd(balance)}</Text>
          </Text>

          <View className="flex-row gap-2 mt-4">
            {quickAmounts.map((v) => (
              <Pressable key={v} onPress={() => setAmount(String(v))} className="px-4 py-2 rounded-full bg-white border border-gray-100 active:scale-95">
                <Text className="text-sm font-bold text-[#1A1A1A]">{v.toLocaleString("vi-VN")}</Text>
              </Pressable>
            ))}
          </View>
        </View>

        <View style={{ paddingBottom: insets.bottom + 12 }}>
          <View className="flex-row flex-wrap">
            {KEYS.map((k) => (
              <Pressable key={k} onPress={() => press(k)} style={{ width: "33.33%" }} className="h-16 items-center justify-center active:bg-black/5 rounded-2xl">
                {k === "DELETE" ? <Delete size={26} color="#1A1A1A" /> : <Text className="text-3xl font-anton text-[#1A1A1A]">{k}</Text>}
              </Pressable>
            ))}
          </View>

          <Pressable
            disabled={!canContinue}
            onPress={() =>
              sileo.info({
                title: activeType === "TOPUP" ? "Top-up" : "Withdraw",
                description: `${formatVnd(amountNumber)} — payment gateway will open here.`,
              })
            }
            className={`mt-3 py-3.5 rounded-3xl items-center active:scale-[0.98] ${canContinue ? "bg-[#1A1A1A]" : "bg-gray-200"}`}
          >
            <Text className={`text-[18px] font-bold ${canContinue ? "text-white" : "text-gray-400"}`}>Continue</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}
