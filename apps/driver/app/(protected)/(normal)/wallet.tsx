import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { DriverWalletTransaction } from "@repo/types";
import {
  AnimatePresence,
  ArrowDownLeft,
  ArrowLeft,
  ArrowUpRight,
  CheckCircle2,
  ChevronUp,
  History,
  Inbox,
  LayoutGrid,
  MotiView,
  haptic,
} from "@repo/ui";
import { EmptyState } from "@/components/ui/EmptyState";
import { FadeMask } from "@/components/ui/FadeMask";
import {
  TransactionCard,
  TransactionCardShimmer,
  TransactionDetailDrawer,
  WalletManageView,
  WalletOverview,
  useWallet,
  useWalletTransactions,
  type WalletFilterType,
} from "@/features/wallet";
import { useUIStore } from "@/store/uiStore";

export default function DriverWalletPage() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const scrollRef = useRef<ScrollView>(null);
  const lastScrollY = useRef(0);

  const setBottomNavVisible = useUIStore((s) => s.setBottomNavVisible);

  const [isManageViewOpen, setIsManageViewOpen] = useState(false);
  const [selectedTransaction, setSelectedTransaction] =
    useState<DriverWalletTransaction | null>(null);
  const [isTransactionDrawerOpen, setIsTransactionDrawerOpen] = useState(false);
  const [filterType, setFilterType] = useState<WalletFilterType>("ALL");
  const [showScrollToTop, setShowScrollToTop] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const {
    wallet,
    isLoading: isWalletLoading,
    refresh: refreshWallet,
  } = useWallet();
  const {
    transactions,
    isLoading: isTransactionsLoading,
    hasNextPage,
    fetchNextPage,
    isFetchingNextPage,
    refresh: refreshTransactions,
  } = useWalletTransactions({ type: filterType });

  const isLoading = isWalletLoading || isTransactionsLoading;

  useEffect(() => {
    setBottomNavVisible(!isManageViewOpen);
    return () => {
      setBottomNavVisible(true);
    };
  }, [isManageViewOpen, setBottomNavVisible]);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await Promise.all([refreshWallet(), refreshTransactions()]);
    } finally {
      setRefreshing(false);
    }
  }, [refreshWallet, refreshTransactions]);

  const handleBack = () => {
    haptic.selection();
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/home" as never);
    }
  };

  const handleFilterChange = (type: WalletFilterType) => {
    if (type === filterType) return;
    haptic.selection();
    setFilterType(type);
    scrollRef.current?.scrollTo({ y: 0, animated: true });
  };

  const handleScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (isManageViewOpen) return;

    const { contentOffset, layoutMeasurement, contentSize } = e.nativeEvent;
    const currentY = contentOffset.y;
    const diff = currentY - lastScrollY.current;
    lastScrollY.current = currentY;

    // Auto-load next page when approaching bottom
    const distanceFromBottom =
      contentSize.height - (currentY + layoutMeasurement.height);
    if (distanceFromBottom < 220 && hasNextPage && !isFetchingNextPage && !isLoading) {
      fetchNextPage();
    }

    if (Math.abs(diff) < 3) return;

    // 1. Floating Bottom Nav visibility
    if (diff > 5 && currentY > 24) {
      setBottomNavVisible(false);
    } else if (diff < -5) {
      setBottomNavVisible(true);
    }

    // 2. Scroll to top button visibility
    if (diff > 0 || currentY < 320) {
      setShowScrollToTop(false);
    } else if (diff < -15) {
      setShowScrollToTop(true);
    }
  };

  const scrollToTop = () => {
    haptic.selection();
    scrollRef.current?.scrollTo({ y: 0, animated: true });
  };

  const handleTransactionPress = (tx: DriverWalletTransaction) => {
    setSelectedTransaction(tx);
    setIsTransactionDrawerOpen(true);
  };

  return (
    <View className="flex-1 bg-[#F7F7F7]">
      {/* Safe-area top spacer so sticky toolbar anchors cleanly below the status bar */}
      <View style={{ height: insets.top }} className="bg-[#F7F7F7]" />

      <ScrollView
        ref={scrollRef}
        className="flex-1"
        showsVerticalScrollIndicator={false}
        onScroll={handleScroll}
        scrollEventThrottle={16}
        stickyHeaderIndices={[2]}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor="#78C841"
            colors={["#78C841"]}
          />
        }
        contentContainerStyle={{
          paddingBottom: Math.max(insets.bottom, 12) + 120,
          paddingHorizontal: 12,
        }}
      >
        {/* 0: Title & Header Area */}
        <View className="pt-3 pb-0 flex-row items-center gap-4">
          <Pressable
            onPress={handleBack}
            accessibilityLabel="Quay lại"
            style={styles.backBtnShadow}
            className="w-10 h-10 rounded-full bg-white border border-gray-100 items-center justify-center shrink-0 active:scale-90"
          >
            <ArrowLeft size={20} color="#374151" />
          </Pressable>
          <View className="flex-1 min-w-0">
            <Text
              numberOfLines={1}
              className="text-[32px] font-bold text-[#1A1A1A] font-anton uppercase tracking-tight"
              style={{ lineHeight: 36 }}
            >
              WALLET & PAYMENTS
            </Text>
            <Text className="text-sm font-medium text-gray-500 mt-0.5">
              Manage your earnings and balance
            </Text>
          </View>
        </View>

        {/* 1: Wallet Balance Card Area */}
        <View className="pt-5 pb-3">
          <WalletOverview
            balance={wallet?.balance || 0}
            onManage={() => setIsManageViewOpen(true)}
            isLoading={isLoading && !wallet}
          />
        </View>

        {/* 2: Sticky Toolbar (Activity History + Filter Chips) */}
        <FadeMask>
          <View className="bg-[#F7F7F7]/95 py-4 gap-3">
            {/* Activity Title */}
            <View className="flex-row items-center gap-2 px-2">
              <View className="bg-gray-200/50 p-2 rounded-xl">
                <History size={16} color="#374151" />
              </View>
              <Text className="text-[17px] font-bold text-[#1A1A1A]">
                Activity History
              </Text>
            </View>

            {/* Filter Chips */}
            <View className="flex-row items-center justify-center gap-2">
              <Pressable
                onPress={() => handleFilterChange("ALL")}
                style={filterType === "ALL" ? styles.activeChipDark : undefined}
                className={`px-4 py-2 rounded-full flex-row items-center gap-2 active:scale-95 ${
                  filterType === "ALL" ? "bg-[#1A1A1A]" : "bg-gray-200/60"
                }`}
              >
                <LayoutGrid
                  size={14}
                  strokeWidth={2.4}
                  color={filterType === "ALL" ? "#FFFFFF" : "#6B7280"}
                />
                <Text
                  className={`text-[11px] font-bold ${
                    filterType === "ALL" ? "text-white" : "text-gray-500"
                  }`}
                >
                  All
                </Text>
              </Pressable>

              <Pressable
                onPress={() => handleFilterChange("IN")}
                style={filterType === "IN" ? styles.activeChipPrimary : undefined}
                className={`px-4 py-2 rounded-full flex-row items-center gap-2 active:scale-95 ${
                  filterType === "IN" ? "bg-primary" : "bg-gray-200/60"
                }`}
              >
                <ArrowDownLeft
                  size={14}
                  strokeWidth={2.4}
                  color={filterType === "IN" ? "#FFFFFF" : "#6B7280"}
                />
                <Text
                  className={`text-[11px] font-bold ${
                    filterType === "IN" ? "text-white" : "text-gray-500"
                  }`}
                >
                  Income
                </Text>
              </Pressable>

              <Pressable
                onPress={() => handleFilterChange("OUT")}
                style={filterType === "OUT" ? styles.activeChipDanger : undefined}
                className={`px-4 py-2 rounded-full flex-row items-center gap-2 active:scale-95 ${filterType === "OUT" ? "bg-red-500" : "bg-gray-200/60"
                  }`}
              >
                <ArrowUpRight
                  size={14}
                  strokeWidth={2.4}
                  color={filterType === "OUT" ? "#FFFFFF" : "#6B7280"}
                />
                <Text
                  className={`text-[11px] font-bold ${
                    filterType === "OUT" ? "text-white" : "text-gray-500"
                  }`}
                >
                  Outcome
                </Text>
              </Pressable>
            </View>
          </View>
        </FadeMask>

        {/* 3: Transactions List */}
        <View className="pt-1 gap-1.5">
          {isLoading && transactions.length === 0 ? (
            <TransactionCardShimmer cardCount={6} />
          ) : transactions.length === 0 ? (
            <EmptyState
              icon={Inbox}
              title="Chưa có giao dịch nào"
              description={
                filterType === "ALL"
                  ? "Bạn chưa thực hiện giao dịch nào trong khoảng thời gian này."
                  : "Không tìm thấy giao dịch nào trong phân loại này."
              }
              className="py-12"
            />
          ) : (
            <>
              {transactions.map((tx) => (
                <TransactionCard
                  key={tx.id}
                  transaction={tx}
                  onPress={() => handleTransactionPress(tx)}
                />
              ))}

              {isFetchingNextPage && <TransactionCardShimmer cardCount={2} />}

              {!hasNextPage && !isFetchingNextPage && (
                <View className="pb-12 pt-6 flex-row items-center justify-center gap-4 opacity-40">
                  <View className="h-[1px] bg-gray-300 w-20" />
                  <View className="items-center gap-1.5">
                    <CheckCircle2 size={16} color="#9CA3AF" />
                    <Text className="text-[12px] font-bold uppercase tracking-widest font-anton text-gray-400">
                      End of list
                    </Text>
                  </View>
                  <View className="h-[1px] bg-gray-300 w-20" />
                </View>
              )}
            </>
          )}
        </View>
      </ScrollView>

      {/* Full-screen Top Up / Withdraw Manage View */}
      <AnimatePresence>
        {isManageViewOpen && (
          <WalletManageView
            balance={wallet?.balance || 0}
            onBack={() => setIsManageViewOpen(false)}
            onRefresh={handleRefresh}
          />
        )}
      </AnimatePresence>

      {/* Floating Scroll To Top Button */}
      <AnimatePresence>
        {showScrollToTop && !isManageViewOpen && (
          <MotiView
            key="wallet-scroll-top"
            from={{ opacity: 0, scale: 0.6 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.6 }}
            className="absolute right-5 z-40"
            style={{ bottom: Math.max(insets.bottom, 8) + 92 }}
          >
            <Pressable
              onPress={scrollToTop}
              accessibilityLabel="Cuộn lên đầu trang"
              style={styles.fabShadow}
              className="w-12 h-12 rounded-full bg-primary items-center justify-center active:scale-90"
            >
              <ChevronUp size={24} color="#FFFFFF" strokeWidth={3} />
            </Pressable>
          </MotiView>
        )}
      </AnimatePresence>

      {/* Transaction Detail & Linked Order Drawer */}
      <TransactionDetailDrawer
        open={isTransactionDrawerOpen}
        transaction={selectedTransaction}
        onClose={() => setIsTransactionDrawerOpen(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  backBtnShadow: {
    boxShadow: "0 1px 2px rgba(0,0,0,0.06)",
  },
  activeChipDark: {
    boxShadow: "0 4px 10px rgba(0,0,0,0.12)",
  },
  activeChipPrimary: {
    boxShadow: "0 4px 10px rgba(120,200,65,0.28)",
  },
  activeChipDanger: {
    boxShadow: "0 4px 10px rgba(239,68,68,0.25)",
  },
  fabShadow: {
    shadowColor: "#78C841",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 12,
    elevation: 6,
  },
});
