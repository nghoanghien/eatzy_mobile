import React, { forwardRef, memo, useCallback, useEffect, useImperativeHandle, useRef, useState } from "react";
import { ScrollView, Text, View } from "react-native";
import type { PaymentMethod } from "@repo/types";
import { formatVnd } from "@repo/lib";
import {
  Banknote,
  Check,
  CheckCircle2,
  ChevronRight,
  CreditCard,
  Wallet,
  X,
  type LucideIcon,
  Pressable,
  useOverlayState,
} from "@repo/ui";
import { TextShimmer } from "@/components/shimmer";
import { AppModal } from "@/components/ui/AppModal";
import { OnSheetAway } from "@/components/ui/SheetAway";
import { useIdleReady } from "@/hooks/useIdleReady";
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
  const drawer = useRef<PaymentMethodHandle>(null);

  return (
    <>
      <View
        className="bg-white rounded-[28px] overflow-hidden border border-gray-100/50"
        style={{ boxShadow: "0 4px 20px rgba(0,0,0,0.03)" }}
      >
        <View className="px-4 py-5 border-b border-gray-50 flex-row items-center justify-between bg-gray-50/30">
          <View className="flex-row items-center gap-2">
            <CreditCard size={20} color="#9CA3AF" />
            <Text className="text-base font-bold text-[#1A1A1A]">Payment Method</Text>
          </View>
          <Pressable onPress={() => drawer.current?.open()} className="flex-row items-center gap-0.5">
            <Text className="text-lime-600 font-bold text-[12px]">View all</Text>
            <ChevronRight size={16} color="#65A30D" />
          </Pressable>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 12, padding: 20, paddingTop: 16 }}
        >
          {METHODS.map((m) => {
            const isSelected = value === m.key;
            const isEatzyPay = m.key === "EATZYPAY";
            const Icon = m.icon;
            return (
              <Pressable
                key={m.key}
                sound="tap"
                onPress={() => onChange(m.key)}
                className={`flex-row items-center gap-3 pl-2 pr-4 py-2 rounded-[22px] border-2 min-w-[160px] active:scale-[0.98] ${
                  isSelected ? "bg-lime-50 border-lime-200" : "bg-white border-gray-200"
                }`}
                style={{
                  boxShadow: isSelected
                    ? "0 0 0 1px #ECFCCB, 0 1px 2px rgba(236,252,203,0.5)"
                    : "0 2px 10px rgba(0,0,0,0.02)",
                }}
              >
                <View
                  className={`w-10 h-10 rounded-[14px] items-center justify-center ${
                    isSelected ? "bg-lime-500" : "bg-gray-100 border border-gray-100"
                  }`}
                >
                  <Icon size={20} color={isSelected ? "#fff" : "#9CA3AF"} />
                </View>
                <View className="min-w-0">
                  <Text
                    className={`text-[9px] font-black uppercase tracking-[0.9px] leading-[13px] ${isSelected ? "text-lime-600/70" : "text-gray-400"}`}
                  >
                    {isEatzyPay ? "E-Wallet" : m.sub}
                  </Text>
                  <View className="flex-row items-center gap-1.5">
                    {isEatzyPay && isWalletLoading ? (
                      <TextShimmer width={70} height={16} />
                    ) : (
                      <Text
                        numberOfLines={1}
                        className={`text-[13px] font-bold tracking-tight ${isSelected ? "text-[#1A1A1A]" : "text-gray-700"}`}
                      >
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

      <PaymentMethodDrawer ref={drawer} selectedValue={value} onChange={onChange} balance={balance} />
    </>
  );
}

interface PaymentMethodHandle {
  open: () => void;
}

interface PaymentMethodDrawerProps {
  selectedValue: PaymentMethod;
  onChange: (m: PaymentMethod) => void;
  balance: number | null;
}

const PaymentMethodDrawer = forwardRef<PaymentMethodHandle, PaymentMethodDrawerProps>(
  function PaymentMethodDrawer(props, ref) {
    const { name, isOpen, setIsOpen } = useOverlayState();
    const close = useCallback(() => setIsOpen(false), [setIsOpen]);
    useImperativeHandle(ref, () => ({ open: () => setIsOpen(true) }));
    useMobileBackHandler(isOpen, close);
    const isPrepared = useIdleReady(1600);
    return (
      <AppModal
        visible={isOpen}
        name={name}
        keepMounted={isPrepared}
        onClose={close}
        height="auto"
        className="bg-white"
      >
        <Methods {...props} onClose={close} />
      </AppModal>
    );
  },
);

/** Does not know whether the drawer is open, so that opening and closing leave it alone. */
const Methods = memo(function Methods({
  selectedValue,
  onChange,
  balance,
  onClose,
}: PaymentMethodDrawerProps & { onClose: () => void }) {
  const [temp, setTemp] = useState<PaymentMethod>(selectedValue);
  useEffect(() => setTemp(selectedValue), [selectedValue]);

  return (
    <>
      {/* Left without confirming: the choice does not wait there for the next time */}
      <OnSheetAway onAway={() => setTemp(selectedValue)} />
      <View className="flex-row items-center justify-between p-6 border-b border-gray-100 bg-white">
        <View>
          <Text className="text-2xl leading-6 font-bold font-anton text-[#1A1A1A] uppercase">PAYMENT GATEWAY</Text>
          <Text className="text-gray-500 text-[10px] font-bold uppercase mt-2">Secure Checkout • Select Method</Text>
        </View>
        <Pressable onPress={onClose} className="p-2 bg-gray-100 rounded-full">
          <X size={20} color="#374151" />
        </Pressable>
      </View>

      <View className="px-4 py-6 gap-3">
        {METHODS.map((m) => {
          const isSelected = temp === m.key;
          const isEatzyPay = m.key === "EATZYPAY";
          const Icon = m.icon;
          return (
            <Pressable
              key={m.key}
              sound="tap"
              onPress={() => setTemp(m.key)}
              className={`p-5 rounded-[28px] border-2 flex-row items-center justify-between ${
                isSelected ? "bg-lime-50 border-lime-500" : "bg-white border-gray-200"
              }`}
              style={
                isSelected
                  ? {
                      boxShadow: "0 4px 6px -1px rgba(0,0,0,0.1), 0 2px 4px -2px rgba(0,0,0,0.1)",
                    }
                  : undefined
              }
            >
              <View className="flex-row items-center gap-4">
                <View
                  className={`w-12 h-12 rounded-2xl items-center justify-center ${isSelected ? "bg-white" : "bg-gray-50"}`}
                >
                  <Icon size={20} color={isSelected ? "#65A30D" : "#6B7280"} />
                </View>
                <View>
                  <Text
                    className={`text-[9px] font-bold uppercase mb-1 ${isSelected ? "text-lime-600/60" : "text-gray-500"}`}
                  >
                    {isEatzyPay ? "Digital Wallet" : m.sub}
                  </Text>
                  <Text
                    className={`text-lg leading-[18px] font-anton font-bold uppercase ${isSelected ? "text-[#1A1A1A]" : "text-gray-500"}`}
                  >
                    {m.label}
                  </Text>
                  {isEatzyPay && balance !== null && (
                    <Text className={`text-[14px] font-bold mt-1.5 ${isSelected ? "text-lime-600" : "text-gray-500"}`}>
                      Balance: {formatVnd(balance)}
                    </Text>
                  )}
                </View>
              </View>
              <View
                className={`w-10 h-10 rounded-full items-center justify-center ${isSelected ? "bg-lime-500" : "bg-gray-100"}`}
                style={
                  isSelected
                    ? {
                        boxShadow: "0 10px 15px -3px #D9F99D, 0 4px 6px -4px #D9F99D",
                      }
                    : undefined
                }
              >
                {isSelected ? (
                  <CheckCircle2 size={24} color="#fff" />
                ) : (
                  <View className="w-4 h-4 rounded-full border-2 border-gray-300" />
                )}
              </View>
            </Pressable>
          );
        })}
      </View>

      <View className="p-4 border-t border-gray-100">
        <Pressable
          onPress={() => {
            onChange(temp);
            onClose();
          }}
          className="h-[60px] rounded-[24px] bg-[#1A1A1A] items-center justify-center active:scale-[0.98]"
          style={{ boxShadow: "0 20px 25px -5px rgba(0,0,0,0.1), 0 8px 10px -6px rgba(0,0,0,0.1)" }}
        >
          <Text className="text-white font-bold text-xl font-anton uppercase tracking-wider">Confirm</Text>
        </Pressable>
      </View>
    </>
  );
});
