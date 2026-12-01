import React, { useCallback, useEffect, useState } from "react";
import { FlatList, StyleSheet, Text, View } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { EmptyState, ItemSheet, PullToRefresh, sileo, useItemSheetHandle, useReload } from "@repo/app-ui";
import { EndOfList, NAV_SPACE, Segmented, count, useNavOnScroll, type Segment } from "@repo/app-ui/kit";
import {
  Bike,
  ChefHat,
  ClipboardList,
  LoadingSpinner,
  MotiView,
  Power,
  Pressable,
  RefreshCw,
  useSwipeConfirmation,
  type LucideIcon,
} from "@repo/ui";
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

/** What the kitchen has to do now, in three steps. */
export function OrdersScreen() {
  const insets = useSafeAreaInsets();
  const onScroll = useNavOnScroll();
  const [tab, setTab] = useState<RestaurantTab>("pending");
  const kitchen = useRestaurantOrders();
  const { pendingOrders, inProgressOrders, waitingDriverOrders, orders, isLoading, isError, refetch } = kitchen;
  const shown = { pending: pendingOrders, in_progress: inProgressOrders, waiting_driver: waitingDriverOrders }[tab];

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
  // The shapes of the rows stand in for them whenever other ones are on their way
  const isWaiting = isLoading || isReloading;

  return (
    <View className="flex-1 bg-[#F7F7F7]">
      <View className="flex-row items-center justify-between gap-3 pl-5 pr-3" style={{ paddingTop: insets.top + 12 }}>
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
      <View className="px-3 pb-1 pt-3">
        <Segmented segments={segments} value={tab} onChange={setTab} />
      </View>

      <MotiView
        key={tab}
        from={{ opacity: 0, translateY: 8 }}
        animate={{ opacity: 1, translateY: 0 }}
        transition={{ type: "timing", duration: 220 }}
        className="flex-1"
      >
        <FlatList
          data={isWaiting ? [] : shown}
          keyExtractor={({ id }) => id}
          renderItem={({ item }) => <OrderRow order={item} onPress={openOrder} ribbon={driverRibbon(item)} />}
          onScroll={onScroll}
          scrollEventThrottle={16}
          initialNumToRender={4}
          maxToRenderPerBatch={4}
          windowSize={7}
          showsVerticalScrollIndicator={false}
          ItemSeparatorComponent={Gap}
          onEndReached={kitchen.loadMore}
          contentContainerStyle={[styles.list, { paddingBottom: NAV_SPACE + insets.bottom }]}
          ListEmptyComponent={
            isWaiting ? (
              <View className="gap-4">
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
                onButtonPress={() => void refetch()}
              />
            ) : (
              <EmptyState className="py-16" {...EMPTY[tab]} />
            )
          }
          ListFooterComponent={
            isWaiting || shown.length === 0 ? null : kitchen.isFetchingNextPage ? (
              <View className="w-full pt-4">
                <OrderRowShimmer />
              </View>
            ) : (
              <EndOfList text={count(shown.length, "order")} />
            )
          }
          ListFooterComponentStyle={styles.footer}
          refreshControl={<PullToRefresh onRefresh={reload} />}
        />
      </MotiView>

      <ItemSheet handle={details} first={shown[0]} delay={900}>
        {(sheet) => (
          <OrderSheet
            sheet={sheet}
            // It goes on to the next step while it is open
            order={orders.find(({ id }) => id === sheet.item?.id) ?? sheet.item}
            actions={{
              accept: kitchen.acceptOrder,
              reject: kitchen.rejectOrder,
              finish: kitchen.finishCooking,
              isBusy: kitchen.isActionLoading,
            }}
          />
        )}
      </ItemSheet>
    </View>
  );
}

const Gap = () => <View className="h-4" />;

/** Whether customers can order now. */
function OpenButton() {
  const { restaurant, isStoreOpen, pending, setOpen } = useRestaurantStore();
  const { confirm } = useSwipeConfirmation();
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
      disabled={isWaiting}
      accessibilityRole="switch"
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
  list: { paddingHorizontal: 12, paddingTop: 12 },
  footer: { minHeight: 88, justifyContent: "center", alignItems: "center" },
  open: { boxShadow: "0 4px 6px -1px rgba(132,204,22,0.3)" },
});
