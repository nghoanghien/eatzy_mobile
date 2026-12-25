import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  TextInput,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { OrderResponse } from "@repo/types";
import {
  ArrowLeft,
  CheckCircle2,
  Compass,
  LayoutGrid,
  OrderCardShimmer,
  Receipt,
  Search,
  Store,
  X,
  XCircle,
  useLoading,
  type LucideIcon,
} from "@repo/ui";
import { EmptyState } from "@/components/ui/EmptyState";
import OrderDetailDrawer from "@/features/orders/components/OrderDetailDrawer";
import OrderHistoryCard from "@/features/orders/components/OrderHistoryCard";
import { useOrderHistory } from "@/features/orders/hooks/useOrderHistory";
import { useUIStore } from "@/store/uiStore";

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

export default function OrderHistoryPage() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { hide } = useLoading();
  const [input, setInput] = useState("");
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [selectedOrder, setSelectedOrder] = useState<OrderResponse | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const listRef = useRef<FlatList<OrderResponse>>(null);
  const lastY = useRef(0);
  const setBottomNavVisible = useUIStore((s) => s.setBottomNavVisible);

  const { orders, isLoading, refresh } = useOrderHistory({ status: statusFilter, search: query });

  useEffect(() => {
    if (!isLoading) hide();
  }, [isLoading, hide]);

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
    [setBottomNavVisible]
  );

  const header = (
    <View>
      <View className="flex-row items-center gap-4 py-3 pb-0">
        <Pressable
          onPress={() => router.back()}
          className="w-10 h-10 rounded-full bg-white border border-gray-100 items-center justify-center active:scale-90"
        >
          <ArrowLeft size={20} color="#374151" />
        </Pressable>
        <View className="flex-1">
          <Text className="text-[32px] font-bold text-[#1A1A1A] font-anton" style={{ lineHeight: 36, letterSpacing: -0.3 }}>
            ORDERS HISTORY
          </Text>
          <Text className="text-sm font-medium text-gray-500 mt-1">Manage and track your past orders</Text>
        </View>
      </View>

      <View className="py-4 mb-2 gap-3 bg-[#F7F7F7]">
        <View className="relative justify-center">
          <View className="absolute left-5 z-10">
            <Search size={20} color="#9CA3AF" />
          </View>
          <TextInput
            value={input}
            onChangeText={setInput}
            onSubmitEditing={() => setQuery(input)}
            returnKeyType="search"
            accessibilityLabel="Search orders, restaurants or address"
            className="h-16 bg-slate-50 border-2 border-white rounded-3xl pl-14 pr-12 text-lg font-bold font-anton text-gray-900"
            style={{ boxShadow: "inset 0 0 20px rgba(0,0,0,0.09)" }}
          />
          {/* Android wraps a long native placeholder on two lines, the web clips it */}
          {!input && (
            <View pointerEvents="none" className="absolute left-[58px] right-12">
              <Text numberOfLines={1} ellipsizeMode="clip" className="text-lg font-bold font-anton text-gray-300">
                Search orders, restaurants or address...
              </Text>
            </View>
          )}
          {input ? (
            <Pressable
              onPress={() => {
                setInput("");
                setQuery("");
              }}
              className="absolute right-3 w-8 h-8 rounded-xl bg-gray-200/50 items-center justify-center"
            >
              <X size={16} color="#6B7280" />
            </Pressable>
          ) : null}
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingRight: 16 }}>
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
      </View>
    </View>
  );

  return (
    <View className="flex-1 bg-[#F7F7F7]">
      <FlatList
        ref={listRef}
        data={isLoading ? [] : orders}
        keyExtractor={(o) => String(o.id)}
        renderItem={({ item }) => (
          <OrderHistoryCard
            order={item}
            onPress={() => {
              setSelectedOrder(item);
              setDrawerOpen(true);
            }}
          />
        )}
        ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
        ListHeaderComponent={header}
        ListEmptyComponent={
          isLoading ? (
            <View className="gap-2.5">
              <OrderCardShimmer />
              <OrderCardShimmer />
              <OrderCardShimmer />
            </View>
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
              onButtonPress={() => router.push({ pathname: "/home", params: { recommend: "true" } })}
              className="py-24"
            />
          )
        }
        ListFooterComponent={
          !isLoading && orders.length >= 3 ? (
            <View className="py-12 flex-row items-center justify-center gap-4 opacity-30">
              <View className="h-px bg-gray-400 w-24" />
              <View className="items-center gap-2">
                <CheckCircle2 size={16} color="#9CA3AF" />
                <Text className="text-[14px] font-bold text-gray-400 uppercase font-anton tracking-wider">End of list</Text>
              </View>
              <View className="h-px bg-gray-400 w-24" />
            </View>
          ) : null
        }
        onScroll={handleScroll}
        scrollEventThrottle={16}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={async () => {
              setRefreshing(true);
              await refresh();
              setRefreshing(false);
            }}
            tintColor="#78C841"
            progressViewOffset={insets.top}
          />
        }
        contentContainerStyle={{ paddingHorizontal: 12, paddingTop: insets.top + 8, paddingBottom: 140 }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      />

      <OrderDetailDrawer open={drawerOpen} onClose={() => setDrawerOpen(false)} order={selectedOrder} />
    </View>
  );
}
