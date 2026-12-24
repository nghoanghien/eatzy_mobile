import React, { useCallback, useMemo, useRef, useState } from "react";
import { FlatList, ScrollView, Text, View, type NativeScrollEvent, type NativeSyntheticEvent } from "react-native";
import { useFocusEffect } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { OrderResponse } from "@repo/types";
import { CheckCircle2, Compass, LayoutGrid, Receipt, Store, XCircle, useLoading } from "@repo/ui";
import { PageTitle } from "@/components/ui/PageTitle";
import { OrderHistoryCardShimmer } from "@/components/shimmer";
import {
  EmptyState,
  FilterChips,
  PullToRefresh,
  SearchField,
  StickyBar,
  useIsTablet,
  useReload,
  useSettled,
  type FilterChip,
} from "@repo/app-ui";
import OrderDetailDrawer, { type OrderDetailHandle } from "@/features/orders/components/OrderDetailDrawer";
import OrderHistoryCard from "@/features/orders/components/OrderHistoryCard";
import { OrderHistoryRow } from "@/features/orders/components/OrderHistoryRow";
import { useOrderHistory } from "@/features/orders/hooks/useOrderHistory";
import { useUIStore } from "@/store/uiStore";
import { useGoBack } from "@/hooks/useGoBack";
import { useGoHome } from "@/hooks/useGoHome";
import { useHeaderSpace, useHistoryGrid } from "@/shared/tablet";

type Status = "ALL" | "DELIVERED" | "CANCELLED";

const STATUS_FILTERS: FilterChip<Status>[] = [
  { value: "ALL", label: "All", icon: LayoutGrid, color: "#1A1A1A" },
  { value: "DELIVERED", label: "Completed", icon: CheckCircle2, color: "#78C841" },
  { value: "CANCELLED", label: "Cancelled", icon: XCircle, color: "#EF4444" },
];

/** More than one order where a tablet has room for them. */
type Row = "toolbar" | "empty" | OrderResponse[];

/** The title is row 0. */
const STICKY_TOOLBAR = [1];

function OrderHistoryPage() {
  const goBack = useGoBack();
  const goHome = useGoHome();
  const insets = useSafeAreaInsets();
  const { hide } = useLoading();
  const [input, setInput] = useState("");
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<Status>("ALL");
  const detail = useRef<OrderDetailHandle>(null);
  const listRef = useRef<FlatList<Row>>(null);
  const isTablet = useIsTablet();
  const headerSpace = useHeaderSpace();
  const { columns, gap, side, cardWidth } = useHistoryGrid();
  const lastY = useRef(0);
  const setBottomNavVisible = useUIStore((s) => s.setBottomNavVisible);

  const { orders, isLoading: isFirstLoading, refresh } = useOrderHistory({ status: statusFilter, search: query });
  const { isReloading, reload } = useReload(refresh);
  const question = useMemo(() => ({ statusFilter, query }), [statusFilter, query]);
  const { isWaiting } = useSettled(question);
  const isLoading = isFirstLoading || isReloading || isWaiting;

  useFocusEffect(
    useCallback(() => {
      if (!isLoading) hide();
    }, [isLoading, hide]),
  );

  // Another list starts at its top, with the search and the chips where they are
  const titleHeight = useRef(0);
  const toTop = useCallback(() => {
    if (lastY.current > titleHeight.current)
      listRef.current?.scrollToOffset({ offset: titleHeight.current, animated: false });
  }, []);
  const chooseStatus = useCallback(
    (next: Status) => {
      toTop();
      setStatusFilter(next);
    },
    [toTop],
  );
  const openOrder = useCallback((order: OrderResponse) => detail.current?.open(order), []);

  const handleScroll = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      const y = e.nativeEvent.contentOffset.y;
      setBottomNavVisible(!(y > lastY.current && y > 20));
      lastY.current = y;
    },
    [setBottomNavVisible],
  );

  const title = (
    <PageTitle
      title="Orders History"
      subtitle="Manage and track your past orders"
      onBack={goBack}
      onLayout={(e) => {
        titleHeight.current = e.nativeEvent.layout.height;
      }}
    />
  );

  const search = (
    <SearchField
      value={input}
      onChangeText={setInput}
      onSubmit={() => {
        toTop();
        setQuery(input);
      }}
      onClear={() => {
        setInput("");
        setQuery("");
      }}
      placeholder="Search your orders..."
    />
  );
  const toolbar = isTablet ? (
    <StickyBar className="mb-2 flex-row items-center justify-between gap-6 px-6 py-3">
      <FilterChips chips={STATUS_FILTERS} value={statusFilter} onChange={chooseStatus} isLarge />
      <View className="flex-1 max-w-[384px]">{search}</View>
    </StickyBar>
  ) : (
    <StickyBar className="py-4 px-3 mb-2 gap-3">
      {search}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: 8, paddingRight: 16 }}
      >
        <FilterChips chips={STATUS_FILTERS} value={statusFilter} onChange={chooseStatus} />
      </ScrollView>
    </StickyBar>
  );

  const hadRows = useRef(false);
  if (orders.length > 0) hadRows.current = true;
  const empty = isLoading ? (
    <OrderHistoryCardShimmer isStill={hadRows.current} />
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
  const rows = useMemo<Row[]>(() => {
    if (isLoading || orders.length === 0) return ["toolbar", "empty"];
    const lines: OrderResponse[][] = [];
    for (let i = 0; i < orders.length; i += columns) lines.push(orders.slice(i, i + columns));
    return ["toolbar", ...lines];
  }, [columns, isLoading, orders]);

  return (
    <View className="flex-1 bg-[#F7F7F7]" style={{ paddingTop: insets.top + headerSpace }}>
      <FlatList
        ref={listRef}
        data={rows}
        keyExtractor={(row) => (typeof row === "string" ? row : String(row[0]?.id))}
        stickyHeaderIndices={STICKY_TOOLBAR}
        // Another chip means other cards: the ones on screen first, the rest a few at a time. On a tablet the rows see to
        // that by themselves
        initialNumToRender={isTablet ? 60 : 5}
        maxToRenderPerBatch={isTablet ? 60 : 2}
        windowSize={isTablet ? 61 : 15}
        renderItem={({ item, index }) => {
          if (item === "toolbar") return toolbar;
          if (item === "empty") return <View style={{ paddingHorizontal: side }}>{empty}</View>;
          if (isTablet)
            return (
              <OrderHistoryRow
                orders={item}
                index={index - 1}
                cardWidth={cardWidth}
                gap={gap}
                side={side}
                onPress={openOrder}
              />
            );
          return (
            <View className="flex-row" style={{ gap, paddingHorizontal: side, paddingBottom: gap }}>
              {item.map((order) => (
                <View key={order.id} style={{ width: cardWidth }}>
                  <OrderHistoryCard order={order} onPress={openOrder} />
                </View>
              ))}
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
            onRefresh={reload}
            pullText="Pull to refresh orders"
            releaseText="Release to refresh"
            refreshingText="Updating..."
          />
        }
        contentContainerStyle={{ paddingBottom: 140 }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      />

      <OrderDetailDrawer ref={detail} />
    </View>
  );
}

export default React.memo(OrderHistoryPage);
