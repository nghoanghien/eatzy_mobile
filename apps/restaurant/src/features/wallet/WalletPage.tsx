import React, { useCallback, useMemo, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useFocusEffect } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import { useItemSheet } from "@repo/app-ui";
import { ListPage, thousands, useFilters } from "@repo/app-ui/kit";
import { Eye, EyeOff, Plus, Pressable, Wallet } from "@repo/ui";
import { useRestaurantSession } from "@/features/auth/hooks/useRestaurantSession";
import { restaurantApi } from "@/services/restaurant-api";
import type { LedgerEntry } from "@/services/restaurant-api/wallet";
import { useStoreList } from "@/shared/useStoreList";
import { LEDGER_FILTERS, ledgerQuestion } from "./ledger";
import { LedgerDetails } from "./LedgerDetails";
import { LedgerRow, LedgerRowShimmer } from "./LedgerRow";
import { WithdrawSheet } from "./WithdrawSheet";

export function WalletPage() {
  const { epoch, user } = useRestaurantSession();
  const [search, setSearch] = useState("");
  const [isHidden, setIsHidden] = useState(false);
  const filters = useFilters(LEDGER_FILTERS);
  const question = useMemo(() => ledgerQuestion(filters.values, search), [filters.values, search]);
  const list = useStoreList("ledger", question, (page, signal) =>
    restaurantApi.wallet.transactions({ ...question, ...page }, signal),
  );
  const balance = useQuery({
    queryKey: ["auth-restaurant", epoch, user?.id, "balance"],
    queryFn: async ({ signal }) => (await restaurantApi.wallet.mine(signal)).balance,
    retry: false,
    meta: { persist: false, skipGlobalError: true },
  });
  const { refetch: refetchBalance } = balance;
  const isKnown = balance.data !== undefined;
  useFocusEffect(
    useCallback(() => {
      if (isKnown) void refetchBalance();
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [refetchBalance]),
  );

  const details = useItemSheet<LedgerEntry>(list.rows[0], 6000);
  const withdrawal = useItemSheet<{ id: 0 }>(null, 0);
  const { open } = details;
  const renderItem = useCallback(
    (row: LedgerEntry) => <LedgerRow row={row} isHidden={isHidden} onPress={open} />,
    [isHidden, open],
  );

  return (
    <>
      <ListPage
        title="Store wallet"
        noun="transaction"
        icon={Wallet}
        isFlat
        shimmer={<LedgerRowShimmer />}
        list={{ ...list, refresh: () => Promise.all([list.refresh(), refetchBalance()]) }}
        renderItem={renderItem}
        search={search}
        onSearch={setSearch}
        searchPlaceholder="Search ID or description"
        filters={filters}
        header={
          <BalanceCard
            balance={balance.data}
            isHidden={isHidden}
            onToggle={() => setIsHidden((is) => !is)}
            onWithdraw={() => withdrawal.open({ id: 0 })}
          />
        }
      />
      <LedgerDetails sheet={details} row={details.item} />
      {withdrawal.isInUse ? (
        <WithdrawSheet key={withdrawal.session} sheet={withdrawal} balance={balance.data ?? 0} />
      ) : null}
    </>
  );
}

interface BalanceCardProps {
  balance?: number;
  isHidden: boolean;
  onToggle: () => void;
  onWithdraw: () => void;
}

function BalanceCard({ balance, isHidden, onToggle, onWithdraw }: BalanceCardProps) {
  const EyeIcon = isHidden ? Eye : EyeOff;
  return (
    <View className="overflow-hidden rounded-[32px] bg-[#1A1A1A] p-6" style={styles.card}>
      <View style={styles.glow} />
      <Pressable
        onPress={onWithdraw}
        disabled={balance === undefined}
        accessibilityRole="button"
        className="absolute right-0 top-0 h-10 flex-row items-center gap-1.5 rounded-bl-[20px] rounded-tr-[32px] bg-lime-400 px-4 active:opacity-80"
      >
        <Plus size={14} color="#000000" strokeWidth={3} />
        <Text className="text-xs font-bold text-black">Withdraw</Text>
      </Pressable>
      <Text className="text-[10px] font-bold uppercase tracking-[2px] text-gray-400">Available balance</Text>
      {balance === undefined ? (
        <View className="mt-3 h-10 w-44 rounded-xl bg-white/10" />
      ) : (
        <View className="mt-1 flex-row items-center">
          <Text numberOfLines={1} className="shrink font-anton text-4xl leading-[52px] tracking-tight text-white">
            {isHidden ? "••••••" : thousands(balance)}
            <Text className="text-lg text-lime-500">{"  "}VND</Text>
          </Text>
          <Pressable
            onPress={onToggle}
            hitSlop={8}
            accessibilityLabel={isHidden ? "Show the balance" : "Hide the balance"}
            className="ml-4 h-9 w-9 items-center justify-center rounded-xl bg-white/10 active:scale-95"
          >
            <EyeIcon size={16} color="#FFFFFF" />
          </Pressable>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { boxShadow: "0 4px 8px rgba(0,0,0,0.1)" },
  glow: {
    position: "absolute",
    top: -64,
    right: -64,
    width: 128,
    height: 128,
    borderRadius: 64,
    boxShadow: "0 0 60px 30px rgba(132,204,22,0.12)",
  },
});
