import React, { useCallback, useEffect, useRef, useState } from "react";
import { FlatList, ScrollView, Text, View, type NativeScrollEvent, type NativeSyntheticEvent } from "react-native";
import { useFocusEffect } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { OrderResponse } from "@repo/types";
import {
  ArrowLeft,
  CheckCircle2,
  Compass,
  LayoutGrid,
  Receipt,
  Store,
  XCircle,
  useLoading,
  type LucideIcon,
  Pressable,
} from "@repo/ui";
import { OrderHistoryCardShimmer } from "@/components/shimmer";
import { PullToRefresh } from "@/components/ui/PullToRefresh";
import { SearchField } from "@/components/ui/SearchField";
import { StickyBar } from "@/components/ui/StickyBar";
import { EmptyState } from "@/components/ui/EmptyState";
import OrderDetailDrawer from "@/features/orders/components/OrderDetailDrawer";
import OrderHistoryCard from "@/features/orders/components/OrderHistoryCard";
import { useOrderHistory } from "@/features/orders/hooks/useOrderHistory";
import { useUIStore } from "@/store/uiStore";
import { useGoBack } from "@/hooks/useGoBack";
import { useGoHome } from "@/hooks/useGoHome";

const STATUS_FILTERS: { value: string; label: string; icon: LucideIcon }[] = [
  { value: "ALL", label: "All", icon: LayoutGrid },
  { value: "DELIVERED", label: "Completed", icon: CheckCircle2 },
  { value: "CANCELLED", label: "Cancelled", icon: XCircle },
];

function filterChipClass(value: string, active: boolean) {
  if (active) {
    if (value === "CANCELLED") return "bg-red-500";
    if (value === "ALL") return "bg-[#1A1A1A]";
    return "bg-primary";
  }
  return "bg-gray-100";
}

/** The title is row 0. */
const STICKY_TOOLBAR = [1];

function OrderHistoryPage() {
  const goBack = useGoBack();
  const goHome = useGoHome();
  const insets = useSafeAreaInsets();
  const { hide } = useLoading();
  const [input, setInput] = useState("");
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [selectedOrder, setSelectedOrder] = useState<OrderResponse | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const listRef = useRef<FlatList<"toolbar" | "empty" | OrderResponse>>(null);
  const lastY = useRef(0);
  const setBottomNavVisible = useUIStore((s) => s.setBottomNavVisible);

  const { orders, isLoading, refresh } = useOrderHistory({ status: statusFilter, search: query });

  useFocusEffect(
    useCallback(() => {
      if (!isLoading) hide();
    }, [isLoading, hide]),
  );

  // Back to top whenever the filter/search changes
  useEffect(() => {
    if (!isLoading) listRef.current?.scrollToOffset({ offset: 0, animated: true });
  }, [statusFilter, query, isLoading]);

  const handleScroll = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      const y = e.nativeEvent.contentOffset.y;
      setBottomNavVisible(!(y > lastY.current && y > 20));
      lastY.current = y;
    },
    [setBottomNavVisible],
  );

  const title = (
    <View className="flex-row items-center gap-4 pt-3 px-3">
      <Pressable
        onPress={goBack}
        className="w-10 h-10 rounded-full bg-white border border-gray-100 items-center justify-center active:scale-90"
      >
        <ArrowLeft size={20} color="#374151" />
      </Pressable>
      <View className="flex-1">
        <Text
          className="text-[32px] font-bold text-[#1A1A1A] font-anton"
          style={{ lineHeight: 36, letterSpacing: -0.3 }}
        >
          ORDERS HISTORY
        </Text>
        <Text className="text-sm font-medium text-gray-500 mt-1">Manage and track your past orders</Text>
      </View>
    </View>
  );

  const toolbar = (
    <StickyBar className="py-4 px-3 mb-2 gap-3">
      <SearchField
        value={input}
        onChangeText={setInput}
        onSubmit={() => setQuery(input)}
        onClear={() => {
          setInput("");
          setQuery("");
        }}
        placeholder="Search orders, restaurants or address..."
      />

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: 8, paddingRight: 16 }}
      >
        {STATUS_FILTERS.map((f) => {
          const active = statusFilter === f.value;
          const Icon = f.icon;
          return (
            <Pressable
              key={f.value}
              onPress={() => setStatusFilter(f.value)}
              className={`px-4 py-2 rounded-full flex-row items-center gap-2 active:scale-95 ${filterChipClass(f.value, active)}`}
            >
              <Icon size={14} color={active ? "#fff" : "#6B7280"} strokeWidth={2.4} />
              <Text className={`text-[11px] font-bold ${active ? "text-white" : "text-gray-500"}`}>{f.label}</Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </StickyBar>
  );

  const empty = isLoading ? (
    <OrderHistoryCardShimmer />
  ) : query || statusFilter !== "ALL" ? (
    <EmptyState
      icon={Store}
      title="No orders found"
      description={query ? "No orders match your search" : "No orders in this category"}
      className="py-24"
    />
  ) : (
    <EmptyState
      icon={Receipt}
      title="You have no orders yet"
      description="Start ordering to build your order history!"
      buttonText="Explore now"
      buttonIcon={Compass}
      onButtonPress={() => goHome({ recommend: "true" })}
      className="py-24"
    />
  );

  // The toolbar is a row of its own, so that it can stick to the top once the title has scrolled away
  const rows: ("toolbar" | "empty" | OrderResponse)[] =
    isLoading || orders.length === 0 ? ["toolbar", "empty"] : ["toolbar", ...orders];

  return (
    <View className="flex-1 bg-[#F7F7F7]" style={{ paddingTop: insets.top }}>
      <FlatList
        ref={listRef}
        data={rows}
        keyExtractor={(row) => (typeof row === "string" ? row : String(row.id))}
        stickyHeaderIndices={STICKY_TOOLBAR}
        renderItem={({ item }) => {
          if (item === "toolbar") return toolbar;
          if (item === "empty") return <View className="px-3">{empty}</View>;
          return (
            <View className="px-3 pb-2.5">
              <OrderHistoryCard
                order={item}
                onPress={() => {
                  setSelectedOrder(item);
                  setDrawerOpen(true);
                }}
              />
            </View>
          );
        }}
        ListHeaderComponent={title}
        ListFooterComponent={
          !isLoading && orders.length >= 3 ? (
            <View className="py-12 flex-row items-center justify-center gap-4 opacity-30">
              <View className="h-px bg-gray-400 w-24" />
              <View className="items-center gap-2">
                <CheckCircle2 size={16} color="#9CA3AF" />
                <Text className="text-[14px] font-bold text-gray-400 uppercase font-anton tracking-wider">
                  End of list
                </Text>
              </View>
              <View className="h-px bg-gray-400 w-24" />
            </View>
          ) : null
        }
        onScroll={handleScroll}
        scrollEventThrottle={16}
        refreshControl={
          <PullToRefresh
            onRefresh={refresh}
            pullText="Pull to refresh orders"
            releaseText="Release to refresh"
            refreshingText="Updating..."
          />
        }
        contentContainerStyle={{ paddingBottom: 140 }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      />

      <OrderDetailDrawer open={drawerOpen} onClose={() => setDrawerOpen(false)} order={selectedOrder} />
    </View>
  );
}

export default React.memo(OrderHistoryPage);
