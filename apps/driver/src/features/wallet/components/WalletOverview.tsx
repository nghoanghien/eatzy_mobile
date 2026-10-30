import React, { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Eye, EyeOff, Plus, haptic } from "@repo/ui";

interface WalletOverviewProps {
  balance: number;
  onManage: () => void;
  isLoading?: boolean;
}

export default function WalletOverview({
  balance,
  onManage,
  isLoading = false,
}: WalletOverviewProps) {
  const [showBalance, setShowBalance] = useState(false);

  const handleToggleBalance = () => {
    if (isLoading) return;
    haptic.selection();
    setShowBalance((prev) => !prev);
  };

  const formattedBalance = Math.floor(balance).toLocaleString("vi-VN");

  return (
    <View
      style={styles.cardShadow}
      className="w-full bg-[#1A1A1A] rounded-[32px] p-6 relative overflow-hidden"
    >
      {/* Top-right action pill (disabled per backend contract: deposit/withdraw unavailable) */}
      <View className="absolute top-0 right-0 z-20">
        <Pressable
          onPress={onManage}
          disabled
          accessibilityLabel="Nạp/rút chưa khả dụng"
          style={styles.pillShadow}
          className={`px-5 py-2.5 bg-primary rounded-tr-[32px] rounded-bl-[32px] flex-row items-center gap-1.5 ${
            isLoading ? "opacity-50" : "opacity-90"
          }`}
        >
          <Plus size={14} strokeWidth={3.5} color="#1F2937" />
          <Text className="font-extrabold text-[#1F2937] text-[11px] uppercase tracking-tight">
            Nạp/rút chưa khả dụng
          </Text>
        </Pressable>
      </View>

      {/* Balance Display */}
      <View className="relative z-10">
        <Text className="text-[10px] font-bold text-gray-400 uppercase tracking-[0.2em] mb-2 opacity-60">
          Available Balance
        </Text>

        <View className="flex-row items-center flex-wrap gap-2.5">
          <View className="flex-row items-baseline gap-2">
            <Text
              className={`text-4xl font-anton tracking-tight text-white ${
                isLoading ? "opacity-20" : ""
              }`}
              style={{ lineHeight: 44 }}
            >
              {isLoading ? "••••••" : showBalance ? formattedBalance : "••••••"}
            </Text>
            <Text className="text-lg font-anton text-primary">VNĐ</Text>
          </View>

          <Pressable
            onPress={handleToggleBalance}
            disabled={isLoading}
            accessibilityLabel={showBalance ? "Ẩn số dư" : "Hiện số dư"}
            className="ml-2 p-2 bg-white/5 rounded-2xl border border-white/5 active:scale-95"
          >
            {showBalance ? (
              <EyeOff size={18} color="#9CA3AF" />
            ) : (
              <Eye size={18} color="#9CA3AF" />
            )}
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  cardShadow: {
    boxShadow: "0 4px 16px rgba(0, 0, 0, 0.08)",
  },
  pillShadow: {
    shadowColor: "#78C841",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 4,
  },
});
