import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { BackHandler, FlatList, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { walletApi } from "@repo/api";
import {
  EmptyState,
  FilterChips,
  PullToRefresh,
  SlidePage,
  StickyBar,
  sileo,
  useIdleReady,
  useItemSheet,
  usePageSide,
  useReload,
  useShapes,
  useSlidePages,
  type FilterChip,
} from "@repo/app-ui";
import {
  EndOfList,
  ListSkeleton,
  ManageWallet,
  NAV_SPACE,
  count,
  openPage,
  thousands,
  useNavOnScroll,
  useNavStore,
  usePagedList,
} from "@repo/app-ui/kit";
import { TopUpSheet, type TopUpSheetHandle } from "@repo/app-ui/transfer";
import type { WalletTransactionResponse } from "@repo/types";
import {
  ArrowDownLeft,
  ArrowLeft,
  ArrowUpRight,
  Eye,
  EyeOff,
  History,
  Inbox,
  LayoutGrid,
  Plus,
  Pressable,
  RefreshCw,
} from "@repo/ui";
import { TransactionDetails } from "./TransactionDetails";
import { TransactionRow, TransactionRowShimmer } from "./TransactionRow";
import { flowQuestion, type Flow } from "./wallet";

const FLOWS: FilterChip<Flow>[] = [
  { value: "ALL", label: "All", icon: LayoutGrid, color: "#1A1A1A" },
  { value: "IN", label: "Income", icon: ArrowDownLeft, color: "#78C841" },
  { value: "OUT", label: "Outcome", icon: ArrowUpRight, color: "#EF4444" },
];
const PAGES = ["manage"] as const;
/** The title and the balance are row 0. */
const STICKY_TOOLBAR = [1];
const GAP = "gap-1.5";

type Line = "toolbar" | "waiting" | "empty" | WalletTransactionResponse;

export function WalletScreen() {
  const insets = useSafeAreaInsets();
  const side = usePageSide(760, 0);
  const onScroll = useNavOnScroll();
  const [flow, setFlow] = useState<Flow>("ALL");
  const [isHidden, setIsHidden] = useState(true);
  const filter = useMemo(() => flowQuestion(flow, ""), [flow]);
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
  const { isReloading, reload } = useReload(() => Promise.all([list.refresh(), balance.refetch()]));
  const isWaiting = useShapes(list.isLoading || !!list.isStale || isReloading);
  const lines = useMemo<Line[]>(
    () => ["toolbar", ...(isWaiting ? ["waiting" as const] : list.rows.length > 0 ? list.rows : ["empty" as const])],
    [isWaiting, list.rows],
  );

  // Another list starts at its top, with the chips where they are
  const listRef = useRef<FlatList<Line>>(null);
  const y = useRef(0);
  const topHeight = useRef(0);
  const choose = useCallback((next: Flow) => {
    if (y.current > topHeight.current) listRef.current?.scrollToOffset({ offset: topHeight.current, animated: false });
    setFlow(next);
  }, []);

  const details = useItemSheet<WalletTransactionResponse>(list.rows[0], 1500, { isInstant: true });
  const { open } = details;

  const client = useQueryClient();
  const topUp = useRef<TopUpSheetHandle>(null);
  const [isManaging, setIsManaging] = useState(false);
  const isPrepared = useIdleReady(3000);
  const { open: slideTo, awayOf } = useSlidePages(PAGES);
  const manage = useCallback(
    (isOn: boolean) => {
      if (isOn) topUp.current?.prepare();
      slideTo(isOn ? PAGES : []);
      requestAnimationFrame(() => {
        useNavStore.getState().setCovered(isOn);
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

  const renderLine = useCallback(
    ({ item }: { item: Line }) => {
      if (item === "toolbar") return <Toolbar flow={flow} onChoose={choose} />;
      if (item === "waiting")
        return (
          <View className="px-3">
            <ListSkeleton count={5} gap={GAP}>
              <TransactionRowShimmer />
            </ListSkeleton>
          </View>
        );
      if (item === "empty")
        return list.isError ? (
          <EmptyState
            className="py-12"
            icon={RefreshCw}
            title="Could not load the data"
            description="Check your connection and try again."
            buttonText="Try again"
            onButtonPress={() => void reload()}
          />
        ) : (
          <EmptyState
            className="py-12"
            icon={Inbox}
            title="No transactions yet"
            description={flow === "ALL" ? "New ones will show up here." : "There are none of this kind."}
          />
        );
      return (
        <View className="px-3 pb-1.5">
          <TransactionRow row={item} onPress={open} />
        </View>
      );
    },
    [choose, flow, list.isError, open, reload],
  );

  return (
    <View className="flex-1 overflow-hidden bg-[#F7F7F7]">
      <View className="flex-1" style={{ paddingTop: insets.top }}>
        <FlatList
          ref={listRef}
          data={lines}
          keyExtractor={(line) => (typeof line === "string" ? line : String(line.id))}
          renderItem={renderLine}
          stickyHeaderIndices={STICKY_TOOLBAR}
          onScroll={(e) => {
            y.current = e.nativeEvent.contentOffset.y;
            onScroll(e);
          }}
          scrollEventThrottle={16}
          showsVerticalScrollIndicator={false}
          maxToRenderPerBatch={6}
          windowSize={9}
          onEndReached={list.loadMore}
          onEndReachedThreshold={0.8}
          contentContainerStyle={{ paddingHorizontal: side, paddingBottom: NAV_SPACE + insets.bottom }}
          ListHeaderComponent={
            <View
              className="px-3"
              onLayout={(e) => {
                topHeight.current = e.nativeEvent.layout.height;
              }}
            >
              <View className="flex-row items-center gap-4 pt-3">
                <Pressable
                  onPress={() => openPage("home")}
                  accessibilityRole="button"
                  accessibilityLabel="Back to the map"
                  className="h-10 w-10 items-center justify-center rounded-full border border-gray-100 bg-white active:scale-90"
                  style={styles.back}
                >
                  <ArrowLeft size={20} color="#374151" />
                </Pressable>
                <View className="flex-1">
                  <Text
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    className="font-anton text-[32px] font-bold leading-[44px] tracking-tight text-[#1A1A1A]"
                  >
                    WALLET & PAYMENTS
                  </Text>
                  <Text className="text-sm font-medium text-gray-500">Manage your earnings and balance</Text>
                </View>
              </View>
              <View className="pb-3 pt-5">
                <BalanceCard
                  balance={balance.data}
                  isHidden={isHidden}
                  onToggle={() => setIsHidden((is) => !is)}
                  onManage={() => manage(true)}
                />
              </View>
            </View>
          }
          ListFooterComponent={
            isWaiting || list.rows.length === 0 ? null : list.isLoadingMore ? (
              <View className="px-3">
                <ListSkeleton count={2} gap={GAP}>
                  <TransactionRowShimmer />
                </ListSkeleton>
              </View>
            ) : list.hasMore ? null : (
              <EndOfList text={count(list.total, "transaction")} />
            )
          }
          refreshControl={
            <PullToRefresh
              onRefresh={reload}
              pullText="Pull to update your wallet"
              releaseText="Release to update"
              refreshingText="Updating..."
            />
          }
        />
      </View>
      <SlidePage away={awayOf("manage")} isOpen={isManaging} isPrepared={isPrepared}>
        <ManageWallet
          balance={balance.data ?? 0}
          onBack={() => manage(false)}
          onRefresh={balance.refetch}
          onContinue={(way, amount) => {
            if (way === "in") topUp.current?.open(amount);
            else
              sileo.info({
                title: "Not available yet",
                description: "Withdrawals in the app are on their way. Nothing was charged.",
              });
          }}
        />
      </SlidePage>
      <TopUpSheet
        ref={topUp}
        returnTo="eatzy-driver://wallet"
        onPaid={() => void client.invalidateQueries({ queryKey: ["driver-wallet"] })}
        onDone={() => manage(false)}
      />
      <TransactionDetails sheet={details} row={details.item} />
    </View>
  );
}

const Toolbar = React.memo(function Toolbar({ flow, onChoose }: { flow: Flow; onChoose: (flow: Flow) => void }) {
  return (
    <StickyBar className="gap-3 px-3 py-4">
      <View className="flex-row items-center gap-2 px-2">
        <View className="rounded-xl bg-gray-200/50 p-2">
          <History size={16} color="#374151" />
        </View>
        <Text className="text-[17px] font-bold text-[#1A1A1A]">Activity History</Text>
      </View>
      <View className="items-center pb-1">
        <FilterChips chips={FLOWS} value={flow} onChange={onChoose} />
      </View>
    </StickyBar>
  );
});

interface BalanceCardProps {
  balance?: number;
  isHidden: boolean;
  onToggle: () => void;
  onManage: () => void;
}

function BalanceCard({ balance, isHidden, onToggle, onManage }: BalanceCardProps) {
  const EyeIcon = isHidden ? Eye : EyeOff;
  const isLoading = balance === undefined;
  return (
    <View className="overflow-hidden rounded-[32px] bg-[#1A1A1A] p-6" style={styles.card}>
      <Text className="mb-2 text-[10px] font-bold uppercase tracking-[2px] text-gray-400 opacity-60">
        Available Balance
      </Text>
      <View className="flex-row items-center gap-2.5">
        <Text
          numberOfLines={1}
          className={`shrink font-anton text-4xl font-black leading-[52px] tracking-tighter text-white ${isLoading ? "opacity-10" : ""}`}
        >
          {isHidden || isLoading ? "••••••" : thousands(Math.floor(balance))}
        </Text>
        <Text className="mt-2 font-anton text-lg font-black leading-[27px] tracking-tighter text-primary">VNĐ</Text>
        <Pressable
          onPress={onToggle}
          disabled={isLoading}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={isHidden ? "Show the balance" : "Hide the balance"}
          className="ml-2 rounded-2xl border border-white/5 bg-white/5 p-2 active:bg-white/10"
        >
          <EyeIcon size={18} color="#9CA3AF" />
        </Pressable>
      </View>
      <Pressable
        onPress={onManage}
        accessibilityRole="button"
        accessibilityLabel="Top up or withdraw"
        className="absolute right-0 top-0 flex-row items-center gap-1.5 rounded-bl-[32px] rounded-tr-[32px] bg-primary px-5 py-2.5 active:opacity-80"
      >
        <Plus size={14} color="#1F2937" strokeWidth={4} />
        <Text className="text-xs font-extrabold uppercase tracking-tight text-gray-800">Top up</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { boxShadow: "0 1px 2px rgba(0,0,0,0.05)" },
  back: { boxShadow: "0 1px 2px rgba(0,0,0,0.05)" },
});
