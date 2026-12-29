import React, { useCallback, useEffect, useMemo, useState } from "react";
import { BackHandler, StyleSheet, Text, View } from "react-native";
import { useFocusEffect } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import {
  ItemSheet,
  SlidePage,
  sileo,
  useIdleReady,
  useIsTablet,
  useItemSheetHandle,
  useSlidePages,
} from "@repo/app-ui";
import { ListPage, ManageWallet, closable, thousands, useFilters, useNavStore, vnd } from "@repo/app-ui/kit";
import { Eye, EyeOff, Plus, Pressable, Wallet, useOverlayState, useSwipeConfirmation } from "@repo/ui";
import { useRestaurantSession } from "@/features/auth/hooks/useRestaurantSession";
import { restaurantApi, restaurantConfig } from "@/services/restaurant-api";
import type { LedgerEntry } from "@/services/restaurant-api/wallet";
import { useStoreList } from "@/shared/useStoreList";
import { LEDGER_FILTERS, ledgerQuestion } from "./ledger";
import { LedgerDetails } from "./LedgerDetails";
import { LedgerRow, LedgerRowShimmer } from "./LedgerRow";
import { ledgerColumns } from "./ledgerTable";
import { WalletWindow } from "./WalletWindow";

/** The smallest payout. */
const LEAST = 50_000;
const PAGES = ["withdraw"] as const;
const OUT = ["out"] as const;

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
  const isTablet = useIsTablet();
  const info = useOverlayState();
  const isInfoPrepared = useIdleReady(1500);
  useFocusEffect(
    useCallback(() => {
      if (isKnown) void refetchBalance();
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [refetchBalance]),
  );

  const { handle: details, open } = useItemSheetHandle<LedgerEntry>();
  const renderItem = useCallback(
    (row: LedgerEntry) => <LedgerRow row={row} isHidden={isHidden} onPress={open} />,
    [isHidden, open],
  );
  const table = useMemo(() => ({ columns: ledgerColumns(isHidden), onPress: open }), [isHidden, open]);

  const { confirm } = useSwipeConfirmation();
  const [isWithdrawing, setIsWithdrawing] = useState(false);
  const isPrepared = useIdleReady(3000);
  const { open: slideTo, awayOf } = useSlidePages(PAGES);
  const showWithdrawal = useCallback(
    (isOn: boolean) => {
      slideTo(isOn ? PAGES : []);
      // The bar leaves together with the page that comes in
      requestAnimationFrame(() => {
        useNavStore.getState().setNavVisible(!isOn);
        setIsWithdrawing(isOn);
      });
    },
    [slideTo],
  );
  useEffect(() => {
    if (!isWithdrawing) return;
    const back = BackHandler.addEventListener("hardwareBackPress", () => {
      showWithdrawal(false);
      return true;
    });
    return () => back.remove();
  }, [isWithdrawing, showWithdrawal]);

  const withdraw = (amount: number) => {
    showWithdrawal(false);
    // The backend has no payout yet: only the sample data can pretend
    if (restaurantConfig.isMock)
      sileo.success({ title: `Withdrawal of ${vnd(amount)} initiated!`, description: "Your funds are on the way." });
    else
      sileo.info({
        title: "Withdrawals are not open yet",
        description: "Nothing was taken from your wallet. Contact Eatzy partner support for a payout.",
      });
  };

  const openInfo = () => {
    info.setIsOpen(true);
    if (isKnown) void refetchBalance();
  };
  const card = (
    <BalanceCard
      balance={balance.data}
      isHidden={isHidden}
      onToggle={() => setIsHidden((is) => !is)}
      onWithdraw={isTablet ? undefined : () => showWithdrawal(true)}
    />
  );

  return (
    <View className="flex-1 overflow-hidden bg-[#F7F7F7]">
      {/* Below the page that slides over it, with its header */}
      <View className="z-0 flex-1">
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
          table={table}
          actions={
            isTablet
              ? [{ icon: Wallet, label: "Open the wallet", text: "Wallet", isMain: true, onPress: openInfo }]
              : undefined
          }
          header={isTablet ? undefined : card}
        />
      </View>
      <SlidePage away={awayOf("withdraw")} isOpen={isWithdrawing} isPrepared={isPrepared}>
        <ManageWallet
          balance={balance.data ?? 0}
          ways={OUT}
          least={LEAST}
          onBack={() => showWithdrawal(false)}
          onRefresh={refetchBalance}
          onContinue={(_, amount) =>
            confirm({
              title: vnd(amount),
              description: "To your bank account. No fee.",
              confirmText: "Slide to withdraw",
              type: "success",
              onConfirm: () => withdraw(amount),
            })
          }
        />
      </SlidePage>
      {isTablet ? (
        <WalletWindow
          sheet={{ ...closable(info), isPrepared: isInfoPrepared }}
          card={card}
          facts={[
            { label: "Owner", value: user?.name || "Not set yet" },
            { label: "Email", value: user?.email || "Not set yet" },
            { label: "Smallest withdrawal", value: vnd(LEAST) },
            { label: "Transfer fee", value: "No fee" },
          ]}
          onWithdraw={
            isKnown
              ? () => {
                  info.setIsOpen(false);
                  showWithdrawal(true);
                }
              : undefined
          }
        />
      ) : null}
      <ItemSheet handle={details} first={list.rows[0]} delay={1500} isInstant={!isTablet}>
        {(sheet) => <LedgerDetails sheet={sheet} row={sheet.item} />}
      </ItemSheet>
    </View>
  );
}

interface BalanceCardProps {
  balance?: number;
  isHidden: boolean;
  onToggle: () => void;
  /** Without it the button is somewhere else. */
  onWithdraw?: () => void;
}

function BalanceCard({ balance, isHidden, onToggle, onWithdraw }: BalanceCardProps) {
  const EyeIcon = isHidden ? Eye : EyeOff;
  return (
    <View className="overflow-hidden rounded-[32px] bg-[#1A1A1A] p-6" style={styles.card}>
      <View style={styles.glow} />
      {onWithdraw ? (
        <Pressable
          onPress={onWithdraw}
          disabled={balance === undefined}
          accessibilityRole="button"
          className="absolute right-0 top-0 h-10 flex-row items-center gap-1.5 rounded-bl-[20px] rounded-tr-[32px] bg-lime-400 px-4 active:opacity-80"
        >
          <Plus size={14} color="#000000" strokeWidth={3} />
          <Text className="text-xs font-bold text-black">Withdraw</Text>
        </Pressable>
      ) : null}
      <Text className="text-[10px] font-bold uppercase tracking-[2px] text-gray-400">Available balance</Text>
      {balance === undefined ? (
        <View className="mt-3 h-10 w-44 rounded-xl bg-white/10" />
      ) : (
        <View className="mt-1 flex-row items-center">
          <Text
            numberOfLines={1}
            className="shrink font-anton text-4xl font-black leading-[52px] tracking-tighter text-white"
          >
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
