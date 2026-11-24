import React, { useState } from "react";
import { StyleSheet, Text, TextInput, View } from "react-native";
import { FocusRing, sileo } from "@repo/app-ui";
import { Button, Sheet, thousands, vnd, type SheetState } from "@repo/app-ui/kit";
import { ChevronRight, Pressable, Wallet, useSwipeConfirmation } from "@repo/ui";
import { restaurantConfig } from "@/services/restaurant-api";
import { Notice } from "@/shared/Notice";

const LEAST = 50_000;

/** How much of the balance goes to the bank account. */
export function WithdrawSheet({ sheet, balance }: { sheet: SheetState; balance: number }) {
  const [amount, setAmount] = useState(0);
  const [isFocused, setIsFocused] = useState(false);
  const { confirm } = useSwipeConfirmation();
  const isTooMuch = amount > balance;
  const isTooLittle = amount > 0 && amount < LEAST;

  const withdraw = () => {
    sheet.close();
    // The backend has no payout yet: only the sample data can pretend
    if (restaurantConfig.isMock)
      sileo.success({ title: `Withdrawal of ${vnd(amount)} initiated!`, description: "Your funds are on the way." });
    else
      sileo.info({
        title: "Withdrawals are not open yet",
        description: "Nothing was taken from your wallet. Contact Eatzy partner support for a payout.",
      });
  };

  return (
    <Sheet
      sheet={sheet}
      title="Withdraw funds"
      height="78%"
      isForm
      footer={
        <Button
          label="Next step"
          icon={ChevronRight}
          disabled={amount < LEAST || isTooMuch}
          onPress={() =>
            confirm({
              title: vnd(amount),
              description: "To your bank account. No fee.",
              confirmText: "Slide to withdraw",
              type: "success",
              onConfirm: withdraw,
            })
          }
        />
      }
    >
      <View className="flex-row items-center gap-3 rounded-3xl border-2 border-white bg-gray-100 p-4">
        <View className="h-10 w-10 items-center justify-center rounded-full bg-white" style={styles.icon}>
          <Wallet size={20} color="#4B5563" />
        </View>
        <View className="flex-1">
          <Text className="text-xs font-bold text-gray-500">Available balance</Text>
          <Text className="text-lg font-bold tracking-tight text-[#1A1A1A]">{vnd(balance)}</Text>
        </View>
        <Pressable
          onPress={() => setAmount(Math.floor(balance))}
          hitSlop={8}
          accessibilityRole="button"
          className="h-9 justify-center rounded-xl border border-gray-200 bg-white px-4 active:scale-95"
        >
          <Text className="text-xs font-bold text-gray-900">All of it</Text>
        </Pressable>
      </View>

      <View className="gap-2 pt-2">
        <Text className="px-1 text-sm font-bold text-gray-700">Amount to withdraw</Text>
        <View>
          <FocusRing isFocused={isFocused} radius={24} color="rgba(163,230,53,0.45)" />
          <View className="flex-row items-center rounded-3xl border-4 border-gray-100 bg-white px-4">
            <Text className="text-2xl font-bold text-gray-400">₫</Text>
            <TextInput
              value={amount ? thousands(amount) : ""}
              onChangeText={(text) => setAmount(Number(text.replace(/\D/g, "").slice(0, 12)))}
              onFocus={() => setIsFocused(true)}
              onBlur={() => setIsFocused(false)}
              placeholder="0"
              placeholderTextColor="#D1D5DB"
              keyboardType="number-pad"
              accessibilityLabel="Amount to withdraw"
              className="flex-1 pl-3 text-3xl font-bold text-[#1A1A1A]"
              style={styles.amount}
            />
          </View>
        </View>
        {isTooMuch ? (
          <Notice>Insufficient balance</Notice>
        ) : isTooLittle ? (
          <Notice tone="amber">{`Minimum withdrawal is ${vnd(LEAST)}`}</Notice>
        ) : null}
      </View>

      {restaurantConfig.isMock ? (
        <View className="gap-2 pt-2">
          <Text className="px-1 text-sm font-bold text-gray-700">To bank account</Text>
          <View className="flex-row items-center gap-4 rounded-3xl border-2 border-gray-200 bg-white p-4">
            <View className="h-10 w-10 items-center justify-center rounded-lg bg-blue-600">
              <Text className="text-xs font-bold text-white">VCB</Text>
            </View>
            <View className="flex-1">
              <View className="flex-row items-center gap-2">
                <Text className="text-base font-bold text-gray-800">Vietcombank</Text>
                <View className="rounded bg-green-100 px-1.5 py-0.5">
                  <Text className="text-[10px] font-bold text-green-700">VERIFIED</Text>
                </View>
              </View>
              <Text className="text-sm text-gray-500">**** **** **** 9988</Text>
            </View>
            <View className="h-5 w-5 items-center justify-center rounded-full border-2 border-blue-500">
              <View className="h-2.5 w-2.5 rounded-full bg-blue-500" />
            </View>
          </View>
        </View>
      ) : null}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  icon: { boxShadow: "0 1px 2px rgba(0,0,0,0.05)" },
  amount: { height: 68, paddingVertical: 0 },
});
