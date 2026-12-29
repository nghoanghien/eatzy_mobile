import React, { memo, useCallback, useEffect, useRef, useState } from "react";
import { FlatList, StyleSheet, Text, View } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  EmptyState,
  ItemSheet,
  PullToRefresh,
  TabPager,
  sileo,
  useColumns,
  useItemSheetHandle,
  usePageWidth,
  useReload,
  useShapes,
  useSide,
  useTabPager,
} from "@repo/app-ui";
import { EndOfList, NAV_SPACE, Segmented, count, useNavOnScroll, type Segment } from "@repo/app-ui/kit";
import {
  Bike,
  ChefHat,
  ClipboardList,
  LoadingSpinner,
  Power,
  Pressable,
  RefreshCw,
  useSwipeConfirmation,
  type LucideIcon,
} from "@repo/ui";
import { useStoreAccess } from "@/features/auth/hooks/useStoreAccess";
import { InboxButton } from "@/features/notifications/InboxButton";
import { useRestaurantStore } from "@/features/store/useRestaurantStore";
import { silenceRestaurantAlerts } from "@/features/sync/alerts";
import { restaurantApi } from "@/services/restaurant-api";
import { tellFailure } from "@/shared/tell";
import { OrderRow, OrderRowShimmer, driverRibbon } from "./components/OrderRow";
import { OrderSheet } from "./components/OrderSheet";
import { useRestaurantOrders } from "./hooks/useRestaurantOrders";
import type { RestaurantOrder, RestaurantTab } from "./types/order.types";
import { mapOrderResponseToRestaurantOrder } from "./utils/order.mappers";

const EMPTY: Record<RestaurantTab, { icon: LucideIcon; title: string; description: string }> = {
  pending: {
    icon: ClipboardList,
    title: "No pending orders",
    description: "New orders from customers will appear here for confirmation.",
  },
  in_progress: {
    icon: ChefHat,
    title: "No orders in progress",
    description: "Orders you have confirmed and are currently preparing.",
  },
  waiting_driver: {
    icon: Bike,
    title: "No orders waiting",
    description: "Orders prepared and waiting for driver pickup.",
  },
};

const LANES: readonly RestaurantTab[] = ["pending", "in_progress", "waiting_driver"];
/** By then the lists have stopped. */
const SLIDE_MS = 500;

/** From here on the three steps fit next to each other. */
const BOARD_WIDTH = 900;

/** What the kitchen has to do now, in three steps. A tablet that lies on its side shows them all at once. */
export function OrdersScreen() {
  const insets = useSafeAreaInsets();
  const hasBoard = usePageWidth() >= BOARD_WIDTH;
  const [tab, setTab] = useState<RestaurantTab>("pending");
  const pager = useTabPager(LANES, tab);
  const kitchen = useRestaurantOrders();
  const { may } = useStoreAccess();
  const { pendingOrders, inProgressOrders, waitingDriverOrders, orders, refetch } = kitchen;
  const lanes = { pending: pendingOrders, in_progress: inProgressOrders, waiting_driver: waitingDriverOrders };

  const { handle: details, open } = useItemSheetHandle<RestaurantOrder>();

  const openOrder = useCallback(
    (next: RestaurantOrder) => {
      silenceRestaurantAlerts();
      open(next);
    },
    [open],
  );

  // From a notification
  const { orderId, at } = useLocalSearchParams<{ orderId?: string; at?: string }>();
  useEffect(() => {
    if (!orderId || !/^[1-9]\d*$/.test(orderId)) return;
    let isWanted = true;
    restaurantApi.orders.detail(Number(orderId)).then(
      (found) => isWanted && openOrder(mapOrderResponseToRestaurantOrder(found)),
      (error) => isWanted && tellFailure("Could not open the order", error),
    );
    return () => {
      isWanted = false;
    };
  }, [at, openOrder, orderId]);

  const side = useSide();
  const segments: Segment<RestaurantTab>[] = [
    {
      id: "pending",
      label: "Pending",
      count: pendingOrders.length,
      badge: { back: "#FACC15", front: "#000000" },
    },
    {
      id: "in_progress",
      label: "In Progress",
      count: inProgressOrders.length,
      badge: { back: "#3B82F6", front: "#FFFFFF" },
    },
    {
      id: "waiting_driver",
      label: "Waiting",
      count: waitingDriverOrders.length,
      badge: { back: "#84CC16", front: "#FFFFFF" },
    },
  ];

  const { isReloading, reload } = useReload(refetch);
  // These do what they did before with every render, and must not have the lists drawn again
  const latest = useRef({ reload, loadMore: kitchen.loadMore, refetch });
  latest.current = { reload, loadMore: kitchen.loadMore, refetch };
  const [acts] = useState(() => ({
    onRefresh: () => latest.current.reload(),
    onMore: () => latest.current.loadMore(),
    onRetry: () => void latest.current.refetch(),
  }));
  const lane = (id: RestaurantTab) => (
    <Lane
      id={id}
      orders={lanes[id]}
      // The shapes of the rows stand in for them whenever other ones are on their way
      isWaiting={kitchen.isLoading || isReloading}
      isError={kitchen.isError}
      isLoadingMore={kitchen.isFetchingNextPage}
      onOpen={openOrder}
      {...acts}
    />
  );

  // The sheet waits with the first order of the list. Another one is only drawn in it once the lists stand still
  const [settledTab, setSettledTab] = useState(tab);
  useEffect(() => {
    const timer = setTimeout(() => setSettledTab(tab), SLIDE_MS);
    return () => clearTimeout(timer);
  }, [tab]);

  return (
    <View className="flex-1 bg-[#F7F7F7]">
      <View
        className="flex-row items-center justify-between gap-3"
        style={{ paddingTop: insets.top + 12, paddingLeft: Math.max(side, 20), paddingRight: side }}
      >
        <Text
          numberOfLines={1}
          className="flex-1 font-anton text-[26px] font-bold uppercase leading-[34px] tracking-tight text-gray-900"
        >
          Current orders
        </Text>
        <View className="flex-row items-center gap-2.5">
          <InboxButton />
          <OpenButton />
        </View>
      </View>
      {hasBoard ? (
        <View className="flex-1 flex-row gap-3 pt-4" style={{ paddingHorizontal: side }}>
          {segments.map(({ id, label, count: amount, badge }) => (
            <View key={id} className="flex-1 overflow-hidden rounded-t-[36px] bg-gray-200/50">
              <View className="flex-row items-center justify-between px-6 pb-1 pt-5">
                <Text className="text-lg font-bold tracking-tight text-[#1A1A1A]">{label}</Text>
                <View
                  className="min-w-[30px] items-center rounded-full px-2.5 py-1"
                  style={{ backgroundColor: amount ? badge?.back : "#E5E7EB" }}
                >
                  <Text className="text-[13px] font-bold" style={{ color: amount ? badge?.front : "#6B7280" }}>
                    {amount}
                  </Text>
                </View>
              </View>
              {lane(id)}
            </View>
          ))}
        </View>
      ) : (
        <>
          <View className="pb-1 pt-3" style={{ paddingHorizontal: side }}>
            <Segmented segments={segments} value={tab} onTap={pager.slideTo} onChange={setTab} />
          </View>
          <TabPager ids={LANES} value={tab} place={pager.place}>
            {lane}
          </TabPager>
        </>
      )}

      <ItemSheet handle={details} first={lanes[settledTab][0]} delay={900}>
        {(sheet) => (
          <OrderSheet
            sheet={sheet}
            // It goes on to the next step while it is open
            order={orders.find(({ id }) => id === sheet.item?.id) ?? sheet.item}
            actions={{
              decide: may("HANDLE_ORDERS") ? { accept: kitchen.acceptOrder, reject: kitchen.rejectOrder } : undefined,
              finish: kitchen.finishCooking,
              isBusy: kitchen.isActionLoading,
            }}
          />
        )}
      </ItemSheet>
    </View>
  );
}

interface LaneProps {
  id: RestaurantTab;
  orders: RestaurantOrder[];
  isWaiting: boolean;
  isError: boolean;
  isLoadingMore: boolean;
  onRefresh: () => Promise<unknown>;
  onMore: () => void;
  onRetry: () => void;
  onOpen: (order: RestaurantOrder) => void;
}

/** The orders of one step. */
const Lane = memo(function Lane(props: LaneProps) {
  const { id, orders, isError, isLoadingMore, onRefresh, onMore, onRetry, onOpen } = props;
  const isWaiting = useShapes(props.isWaiting);
  const insets = useSafeAreaInsets();
  const onScroll = useNavOnScroll();
  const pageWidth = usePageWidth();
  const fitting = useColumns(320, 2);
  const side = useSide();
  const isBoard = pageWidth >= BOARD_WIDTH;
  const columns = isBoard ? 1 : fitting;
  const width = (pageWidth - 2 * side - (columns - 1) * GAP) / columns;
  return (
    <FlatList
      key={columns}
      numColumns={columns}
      columnWrapperStyle={columns > 1 ? styles.row : undefined}
      data={isWaiting ? [] : orders}
      keyExtractor={(order) => order.id}
      renderItem={({ item }) => (
        <View style={columns > 1 ? { width } : undefined}>
          <OrderRow order={item} onPress={onOpen} ribbon={driverRibbon(item)} />
        </View>
      )}
      onScroll={onScroll}
      scrollEventThrottle={16}
      initialNumToRender={4}
      maxToRenderPerBatch={4}
      windowSize={7}
      showsVerticalScrollIndicator={false}
      ItemSeparatorComponent={Gap}
      onEndReached={onMore}
      contentContainerStyle={[
        styles.list,
        { paddingHorizontal: isBoard ? 12 : side, paddingBottom: NAV_SPACE + insets.bottom },
      ]}
      ListEmptyComponent={
        isWaiting ? (
          <View style={styles.row}>
            {[0, 1, 2].map((i) => (
              <OrderRowShimmer key={i} index={i} />
            ))}
          </View>
        ) : isError ? (
          <EmptyState
            className="py-16"
            icon={RefreshCw}
            title="Could not load the orders"
            description="Check your connection and try again."
            buttonText="Try again"
            onButtonPress={onRetry}
          />
        ) : (
          <EmptyState className="py-16" {...EMPTY[id]} />
        )
      }
      ListFooterComponent={
        isWaiting || orders.length === 0 ? null : isLoadingMore ? (
          <View className="w-full pt-4">
            <OrderRowShimmer />
          </View>
        ) : (
          <EndOfList text={count(orders.length, "order")} />
        )
      }
      ListFooterComponentStyle={styles.footer}
      refreshControl={<PullToRefresh onRefresh={onRefresh} />}
    />
  );
});

/** As between the orders of the history. */
const GAP = 8;
const Gap = () => <View style={{ height: GAP }} />;

/** Whether customers can order now. Not everybody at the store changes that. */
function OpenButton() {
  const { restaurant, isStoreOpen, pending, setOpen } = useRestaurantStore();
  const { confirm } = useSwipeConfirmation();
  const mayChange = useStoreAccess().may("MANAGE_STORE");
  const isWaiting = !restaurant || pending;

  const change = async () => {
    try {
      await setOpen(!isStoreOpen);
      sileo.success({
        title: isStoreOpen ? "The store is closed" : "The store is open",
        description: isStoreOpen ? "Customers cannot order for now." : "New orders can come in.",
      });
    } catch (error) {
      tellFailure("Could not change the status", error);
    }
  };

  return (
    <Pressable
      onPress={() =>
        confirm({
          title: isStoreOpen ? "Deactivate App" : "Activate App",
          description: isStoreOpen
            ? "Deactivating will stop receiving new orders. Are you sure?"
            : "Activate the app to receive new orders from customers.",
          confirmText: isStoreOpen ? "Slide to deactivate" : "Slide to activate",
          type: isStoreOpen ? "warning" : "success",
          onConfirm: change,
        })
      }
      disabled={isWaiting || !mayChange}
      accessibilityRole={mayChange ? "switch" : "text"}
      accessibilityLabel="The store takes orders"
      accessibilityState={{ checked: isStoreOpen, busy: isWaiting }}
      className={`h-10 flex-row items-center gap-2 rounded-2xl px-4 active:scale-[0.98] ${
        !isWaiting && isStoreOpen ? "bg-primary" : "border-2 border-gray-200 bg-gray-100"
      }`}
      style={!isWaiting && isStoreOpen ? styles.open : undefined}
    >
      {isWaiting ? (
        <LoadingSpinner size={16} color="#9CA3AF" />
      ) : (
        <Power size={16} color={isStoreOpen ? "#FFFFFF" : "#6B7280"} strokeWidth={2.4} />
      )}
      <Text
        className={`text-sm font-bold ${isWaiting ? "text-gray-400" : isStoreOpen ? "text-white" : "text-gray-500"}`}
      >
        {isWaiting ? "Loading..." : isStoreOpen ? "Open" : "Closed"}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  list: { paddingTop: 12 },
  row: { gap: GAP },
  footer: { minHeight: 88, justifyContent: "center", alignItems: "center" },
  open: { boxShadow: "0 4px 6px -1px rgba(132,204,22,0.3)" },
});
