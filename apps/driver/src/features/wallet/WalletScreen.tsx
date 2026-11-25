import React, { useCallback, useEffect, useMemo, useState } from "react";
import { BackHandler, StyleSheet, Text, View } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { walletApi } from "@repo/api";
import { SlidePage, useIdleReady, useItemSheet, useSlidePages } from "@repo/app-ui";
import { ListPage, thousands, useFilters, useNavStore, usePagedList } from "@repo/app-ui/kit";
import type { WalletTransactionResponse } from "@repo/types";
import { Eye, EyeOff, Plus, Pressable, Wallet } from "@repo/ui";
import { ManageWallet } from "./ManageWallet";
import { TransactionDetails } from "./TransactionDetails";
import { TransactionRow, TransactionRowShimmer } from "./TransactionRow";
import { flowQuestion, type Flow } from "./wallet";

const FLOWS: { id: Flow; label: string; on: string }[] = [
  { id: "ALL", label: "All", on: "bg-[#1A1A1A]" },
  { id: "IN", label: "Income", on: "bg-lime-500" },
  { id: "OUT", label: "Outcome", on: "bg-red-500" },
];
const PAGES = ["manage"] as const;

export function WalletScreen() {
  const [search, setSearch] = useState("");
  const [flow, setFlow] = useState<Flow>("ALL");
  const [isHidden, setIsHidden] = useState(true);
  const filters = useFilters([]);
  const filter = useMemo(() => flowQuestion(flow, search), [flow, search]);
  const list = usePagedList(
    "driver-wallet",
    ({ page, size, sort, filter }) => walletApi.getMyWalletTransactions({ page, size, sort, filter }),
    {
      size: 15,
      sort: "createdAt,desc",
      filter,
    },
  );
  const balance = useQuery({
    queryKey: ["driver-wallet", "balance"],
    queryFn: async () => (await walletApi.getMyWallet()).data?.balance ?? 0,
    meta: { skipGlobalError: true },
  });

  const details = useItemSheet<WalletTransactionResponse>(list.rows[0], 6000);
  const { open } = details;
  const renderItem = useCallback(
    (row: WalletTransactionResponse) => <TransactionRow row={row} onPress={open} />,
    [open],
  );

  const [isManaging, setIsManaging] = useState(false);
  const isPrepared = useIdleReady(3000);
  const { open: slideTo, awayOf } = useSlidePages(PAGES);
  const manage = useCallback(
    (isOn: boolean) => {
      slideTo(isOn ? ["manage"] : []);
      requestAnimationFrame(() => {
        useNavStore.getState().setNavVisible(!isOn);
        setIsManaging(isOn);
      });
    },
    [slideTo],
  );
  useEffect(() => {
    if (!isManaging) return;
    const back = BackHandler.addEventListener("hardwareBackPress", () => {
      manage(false);
      return true;
    });
    return () => back.remove();
  }, [isManaging, manage]);

  return (
    <View className="flex-1 overflow-hidden bg-[#F7F7F7]">
      {/* Below the page that slides over it, with its header */}
      <View className="z-0 flex-1">
        <ListPage
          title="Wallet & payments"
          noun="transaction"
          icon={Wallet}
          shimmer={<TransactionRowShimmer />}
          list={{ ...list, refresh: () => Promise.all([list.refresh(), balance.refetch()]) }}
          renderItem={renderItem}
          search={search}
          onSearch={setSearch}
          searchPlaceholder="Search transactions"
          filters={filters}
          isNarrowed={flow !== "ALL"}
          header={
            <View className="gap-5">
              <BalanceCard
                balance={balance.data}
                isHidden={isHidden}
                onToggle={() => setIsHidden((is) => !is)}
                onManage={() => manage(true)}
              />
              <View className="gap-3">
                <Text className="px-1 font-anton text-xl font-bold uppercase leading-[28px] text-[#1A1A1A]">
                  Activity history
                </Text>
                <View className="flex-row gap-2">
                  {FLOWS.map(({ id, label, on }) => (
                    <Pressable
                      key={id}
                      onPress={() => setFlow(id)}
                      accessibilityRole="button"
                      accessibilityState={{ selected: flow === id }}
                      className={`rounded-full border px-5 py-2.5 active:scale-95 ${
                        flow === id ? `border-transparent ${on}` : "border-gray-200 bg-white"
                      }`}
                    >
                      <Text className={`text-[13px] font-bold ${flow === id ? "text-white" : "text-gray-500"}`}>
                        {label}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </View>
            </View>
          }
        />
      </View>
      <SlidePage away={awayOf("manage")} isOpen={isManaging} isPrepared={isPrepared}>
        <ManageWallet balance={balance.data ?? 0} onBack={() => manage(false)} />
      </SlidePage>
      <TransactionDetails sheet={details} row={details.item} />
    </View>
  );
}

interface BalanceCardProps {
  balance?: number;
  isHidden: boolean;
  onToggle: () => void;
  onManage: () => void;
}

function BalanceCard({ balance, isHidden, onToggle, onManage }: BalanceCardProps) {
  const EyeIcon = isHidden ? Eye : EyeOff;
  return (
    <View className="overflow-hidden rounded-[32px] bg-[#1A1A1A] p-6" style={styles.card}>
      <View style={styles.glow} />
      <Pressable
        onPress={onManage}
        accessibilityRole="button"
        className="absolute right-0 top-0 h-10 flex-row items-center gap-1.5 rounded-bl-[24px] rounded-tr-[32px] bg-lime-400 px-4 active:opacity-80"
      >
        <Plus size={14} color="#1F2937" strokeWidth={4} />
        <Text className="text-xs font-extrabold text-gray-800">Top up / Withdraw</Text>
      </Pressable>
      <Text className="text-[10px] font-bold uppercase tracking-[2px] text-gray-400">Balance</Text>
      <View className="mt-3 flex-row items-center">
        <Text numberOfLines={1} className="shrink font-anton text-4xl leading-[52px] tracking-tight text-white">
          {isHidden || balance === undefined ? "••••••" : thousands(balance)}
          <Text className="text-lg text-lime-500">{"  "}VNĐ</Text>
        </Text>
        <Pressable
          onPress={onToggle}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={isHidden ? "Show the balance" : "Hide the balance"}
          className="ml-4 h-9 w-9 items-center justify-center rounded-xl bg-white/10 active:scale-95"
        >
          <EyeIcon size={16} color="#FFFFFF" />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { boxShadow: "0 4px 8px rgba(0,0,0,0.1)" },
  glow: {
    position: "absolute",
    bottom: -64,
    right: -64,
    width: 128,
    height: 128,
    borderRadius: 64,
    boxShadow: "0 0 60px 30px rgba(132,204,22,0.12)",
  },
});
