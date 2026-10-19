import React, { useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import type { PaymentMethod } from "@repo/types";
import { formatVnd } from "@repo/lib";
import { Banknote, Check, CheckCircle2, ChevronRight, CreditCard, TextShimmer, Wallet, X, type LucideIcon } from "@repo/ui";
import { AppModal } from "@/components/ui/AppModal";
import { useMobileBackHandler } from "@/hooks/useMobileBackHandler";
import { useWallet } from "@/features/wallet/hooks/useWallet";

interface MethodDef {
  key: PaymentMethod;
  label: string;
  icon: LucideIcon;
  sub: string;
}

const METHODS: MethodDef[] = [
  { key: "EATZYPAY", label: "EatzyPay", icon: Wallet, sub: "E-Wallet" },
  { key: "VNPAY", label: "VnPay", icon: CreditCard, sub: "QR Code" },
  { key: "CASH", label: "By Cash", icon: Banknote, sub: "COD" },
];

interface PaymentMethodSelectorProps {
  value: PaymentMethod;
  onChange: (m: PaymentMethod) => void;
}

/** Horizontal method chips + "View all" drawer. */
export default function PaymentMethodSelector({ value, onChange }: PaymentMethodSelectorProps) {
  const { balance, isLoading: isWalletLoading } = useWallet();
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  return (
    <>
      <View
        className="bg-white rounded-[28px] overflow-hidden border border-gray-100/50"
        style={{ shadowColor: "#000", shadowOpacity: 0.03, shadowRadius: 20, elevation: 2 }}
      >
        <View className="px-4 py-5 border-b border-gray-50 flex-row items-center justify-between bg-gray-50/30">
          <View className="flex-row items-center gap-2">
            <CreditCard size={20} color="#9CA3AF" />
            <Text className="font-bold text-[#1A1A1A]">Payment Method</Text>
          </View>
          <Pressable onPress={() => setIsDrawerOpen(true)} className="flex-row items-center gap-0.5">
            <Text className="text-lime-600 font-bold text-[12px]">View all</Text>
            <ChevronRight size={16} color="#65A30D" />
          </Pressable>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 12, padding: 20, paddingTop: 16, paddingBottom: 16 }}
        >
          {METHODS.map((m) => {
            const isSelected = value === m.key;
            const isEatzyPay = m.key === "EATZYPAY";
            const Icon = m.icon;
            return (
              <Pressable
                key={m.key}
                onPress={() => onChange(m.key)}
                className={`flex-row items-center gap-3 pl-2 pr-4 py-2 rounded-[22px] border-2 min-w-[160px] active:scale-[0.98] ${
                  isSelected ? "bg-lime-50 border-lime-200" : "bg-white border-gray-200"
                }`}
              >
                <View
                  className={`w-10 h-10 rounded-[14px] items-center justify-center ${
                    isSelected ? "bg-lime-500" : "bg-gray-100 border border-gray-100"
                  }`}
                >
                  <Icon size={20} color={isSelected ? "#fff" : "#9CA3AF"} />
                </View>
                <View className="min-w-0">
                  <Text className={`text-[9px] font-black uppercase tracking-[1px] ${isSelected ? "text-lime-600/70" : "text-gray-400"}`}>
                    {isEatzyPay ? "E-Wallet" : m.sub}
                  </Text>
                  <View className="flex-row items-center gap-1.5">
                    {isEatzyPay && isWalletLoading ? (
                      <TextShimmer height={16} className="w-[70px]" />
                    ) : (
                      <Text numberOfLines={1} className={`text-[13px] font-bold ${isSelected ? "text-[#1A1A1A]" : "text-gray-700"}`}>
                        {isEatzyPay ? formatVnd(balance || 0).replace("₫", "đ") : m.label}
                      </Text>
                    )}
                    {isSelected && (
                      <View className="w-4 h-4 rounded-full bg-lime-500 items-center justify-center">
                        <Check size={10} color="#fff" strokeWidth={5} />
                      </View>
                    )}
                  </View>
                </View>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      <PaymentMethodDrawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        selectedValue={value}
        onChange={onChange}
        balance={balance}
      />
    </>
  );
}

interface PaymentMethodDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  selectedValue: PaymentMethod;
  onChange: (m: PaymentMethod) => void;
  balance: number | null;
}

function PaymentMethodDrawer({ isOpen, onClose, selectedValue, onChange, balance }: PaymentMethodDrawerProps) {
  useMobileBackHandler(isOpen, onClose);
  const [temp, setTemp] = useState<PaymentMethod>(selectedValue);

  React.useEffect(() => {
    if (isOpen) setTemp(selectedValue);
  }, [isOpen, selectedValue]);

  return (
    <AppModal visible={isOpen} onClose={onClose} height="auto" className="bg-white">
      <View className="flex-row items-center justify-between p-6 border-b border-gray-100 bg-white">
        <View>
          <Text className="text-2xl font-bold font-anton text-[#1A1A1A] uppercase">PAYMENT GATEWAY</Text>
          <Text className="text-gray-500 text-[10px] font-bold uppercase mt-2">Secure Checkout • Select Method</Text>
        </View>
        <Pressable onPress={onClose} className="p-2 bg-gray-100 rounded-full">
          <X size={20} color="#374151" />
        </Pressable>
      </View>

      <View className="p-4 gap-3">
        {METHODS.map((m) => {
          const isSelected = temp === m.key;
          const isEatzyPay = m.key === "EATZYPAY";
          const Icon = m.icon;
          return (
            <Pressable
              key={m.key}
              onPress={() => setTemp(m.key)}
              className={`p-5 rounded-[28px] border-2 flex-row items-center justify-between ${
                isSelected ? "bg-lime-50/30 border-lime-500" : "bg-white border-gray-200"
              }`}
            >
              <View className="flex-row items-center gap-4">
                <View className={`w-12 h-12 rounded-2xl items-center justify-center ${isSelected ? "bg-white" : "bg-gray-50"}`}>
                  <Icon size={22} color={isSelected ? "#65A30D" : "#6B7280"} />
                </View>
                <View>
                  <Text className={`text-[9px] font-bold uppercase mb-1 ${isSelected ? "text-lime-600/60" : "text-gray-500"}`}>
                    {isEatzyPay ? "Digital Wallet" : m.sub}
                  </Text>
                  <Text className={`text-lg font-anton font-bold uppercase ${isSelected ? "text-[#1A1A1A]" : "text-gray-500"}`}>
                    {m.label}
                  </Text>
                  {isEatzyPay && balance !== null && (
                    <Text className={`text-[14px] font-bold mt-1.5 ${isSelected ? "text-lime-600" : "text-gray-500"}`}>
                      Balance: {formatVnd(balance)}
                    </Text>
                  )}
                </View>
              </View>
              <View className={`w-6 h-6 rounded-full border-2 items-center justify-center ${isSelected ? "bg-lime-500 border-lime-500" : "border-gray-200"}`}>
                {isSelected ? <Check size={14} color="#fff" strokeWidth={4} /> : null}
              </View>
            </Pressable>
          );
        })}
      </View>

      <View className="p-4 pt-0">
        <Pressable
          onPress={() => {
            onChange(temp);
            onClose();
          }}
          className="h-14 rounded-[20px] bg-[#1A1A1A] flex-row items-center justify-center gap-2 active:scale-[0.98]"
        >
          <CheckCircle2 size={20} color="#fff" />
          <Text className="text-white font-bold text-lg">Confirm</Text>
        </Pressable>
      </View>
    </AppModal>
  );
}
