import React, { useMemo, useCallback, useState, useEffect } from "react";
import { View, Text, TouchableOpacity, ScrollView } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  haptic,
  cn,
  List,
  OrderCardShimmer,
  useSwipeConfirmation,
  Power,
  ClipboardList,
  ChefHat,
  Bike,
  CheckCircle2,
  toast,
} from "@repo/ui";
import { formatVnd, getErrorMessage } from "@repo/lib";
import { useRestaurantIdentity } from "../../src/features/auth";
import { restaurantApi } from "../../src/services/restaurant-api";
import {
  OrderTabs,
  OrderCard,
  OrderDetailDrawer,
  useRestaurantOrders,
  RestaurantOrder,
  RestaurantTab,
} from "../../src/features/orders";
import { RestaurantBottomNav } from "../../src/features/navigation";

export default function RestaurantOrdersRoute() {
  const { confirm } = useSwipeConfirmation();
  const { isStoreOpen, refetch: refetchIdentity } = useRestaurantIdentity();

  // Screen UI state
  const [activeTab, setActiveTab] = useState<RestaurantTab>("pending");
  const [selectedOrder, setSelectedOrder] = useState<RestaurantOrder | null>(
    null,
  );

  // TanStack Query API orders hook
  const {
    orders,
    pendingOrders,
    inProgressOrders,
    waitingDriverOrders,
    counts,
    isLoading,
    isRefetching,
    refetch,
    acceptOrder,
    finishCooking,
    rejectOrder,
    isActionLoading,
    isError,
    error,
  } = useRestaurantOrders();

  // Orders filtered by the active operational tab
  const displayedOrders = useMemo(() => {
    switch (activeTab) {
      case "pending":
        return pendingOrders;
      case "in_progress":
        return inProgressOrders;
      case "waiting_driver":
        return waitingDriverOrders;
      default:
        return orders;
    }
  }, [activeTab, pendingOrders, inProgressOrders, waitingDriverOrders, orders]);

  // Keep selected order in sync when query data refetches in background
  useEffect(() => {
    if (selectedOrder) {
      const freshOrder = orders.find((o) => o.id === selectedOrder.id);
      if (freshOrder && freshOrder.status !== selectedOrder.status) {
        setSelectedOrder(freshOrder);
      }
    }
  }, [orders, selectedOrder]);

  const handleToggleStore = () => {
    const nextStatus = !isStoreOpen;
    confirm({
      title: nextStatus ? "Activate App" : "Deactivate App",
      description: nextStatus
        ? "Activate the app to receive new orders from customers."
        : "Deactivating will stop receiving new orders. Are you sure?",
      confirmText: nextStatus ? "Activate" : "Deactivate",
      type: nextStatus ? "success" : "warning",
      onConfirm: async () => {
        haptic.medium();
        try {
          await restaurantApi.restaurant.setOpen(nextStatus);
          await refetchIdentity();
        } catch (error) {
          if (!(error instanceof Error && error.name === "CanceledError"))
            toast.error(getErrorMessage(error));
        }
      },
    });
  };

  const handleSelectOrder = useCallback(
    (order: RestaurantOrder) => {
      setSelectedOrder(order);
    },
    [setSelectedOrder],
  );

  const handleAcceptOrder = useCallback(
    (orderId: string) => {
      acceptOrder(orderId);
    },
    [acceptOrder],
  );

  const handleRejectOrder = useCallback(
    (orderId: string, reason: string) => {
      rejectOrder(orderId, reason);
      if (selectedOrder?.id === orderId) {
        setSelectedOrder(null);
      }
    },
    [rejectOrder, selectedOrder],
  );

  const handleFinishCooking = useCallback(
    (orderId: string) => {
      finishCooking(orderId);
    },
    [finishCooking],
  );

  const renderOrderItem = useCallback(
    ({ item }: { item: RestaurantOrder }) => (
      <OrderCard
        order={item}
        onSelect={() => handleSelectOrder(item)}
        formatVnd={formatVnd}
      />
    ),
    [handleSelectOrder, formatVnd],
  );

  // Matching Empty States for each tab
  const renderEmptyComponent = useMemo(() => {
    const emptyConfig = {
      pending: {
        icon: ClipboardList,
        title: "No pending orders",
        description:
          "New orders from customers will appear here for confirmation.",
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
    }[activeTab];

    const Icon = emptyConfig.icon;

    return (
      <View className="items-center justify-center py-20 px-6">
        <View
          style={{
            shadowColor: "#000",
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.05,
            shadowRadius: 8,
            elevation: 2,
          }}
          className="w-20 h-20 rounded-[32px] bg-white items-center justify-center border-2 border-gray-100 mb-4"
        >
          <Icon size={36} color="#9CA3AF" strokeWidth={1.8} />
        </View>
        <Text className="text-base font-bold text-[#1A1A1A] mb-1.5 tracking-tight text-center">
          {emptyConfig.title}
        </Text>
        <Text className="text-gray-400 text-xs font-medium text-center max-w-[260px] leading-relaxed">
          {emptyConfig.description}
        </Text>
      </View>
    );
  }, [activeTab]);

  // End of list footer matching web orders page
  const renderListFooter = useMemo(() => {
    if (displayedOrders.length === 0) return null;

    return (
      <View
        style={{ opacity: 0.4 }}
        className="pb-8 pt-4 flex-row items-center justify-center gap-3"
      >
        <View className="h-[1px] bg-gray-300 w-16" />
        <View className="items-center gap-1">
          <CheckCircle2 size={16} color="#9CA3AF" />
          <Text className="text-[12px] font-bold text-gray-400 uppercase font-anton tracking-wider">
            End of list
          </Text>
        </View>
        <View className="h-[1px] bg-gray-300 w-16" />
      </View>
    );
  }, [displayedOrders.length]);

  return (
    <SafeAreaView className="flex-1 bg-[#F7F7F7]" edges={["top"]}>
      {/* Header - Matching eatzy_frontend exactly */}
      <View className="px-5 pt-3 pb-2 bg-[#F7F7F7]">
        <View className="flex-row items-center justify-between">
          <View>
            <Text className="text-2xl font-anton font-bold text-gray-900 uppercase tracking-tight">
              CURRENT ORDERS
            </Text>
          </View>

          <TouchableOpacity
            activeOpacity={0.85}
            onPress={handleToggleStore}
            style={
              isStoreOpen
                ? {
                    shadowColor: "#84CC16",
                    shadowOffset: { width: 0, height: 4 },
                    shadowOpacity: 0.3,
                    shadowRadius: 8,
                    elevation: 4,
                  }
                : undefined
            }
            className={cn(
              "flex-row items-center gap-2 px-4 py-2.5 rounded-2xl",
              isStoreOpen
                ? "bg-primary"
                : "bg-gray-100 border-2 border-gray-200",
            )}
          >
            <Power
              size={16}
              color={isStoreOpen ? "#FFFFFF" : "#6B7280"}
              strokeWidth={2.5}
            />
            <Text
              className={cn(
                "font-bold text-sm",
                isStoreOpen ? "text-white" : "text-gray-500",
              )}
            >
              {isStoreOpen ? "Open" : "Closed"}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Status Tabs: Pending, In Progress, Waiting */}
      <OrderTabs
        activeTab={activeTab}
        onTabChange={setActiveTab}
        counts={counts}
      />

      {isError && (
        <View className="mx-5 my-2 rounded-2xl bg-red-50 p-4">
          <Text accessibilityRole="alert" className="text-red-700">
            {getErrorMessage(error, "Không thể tải danh sách đơn hàng.")}
          </Text>
          <TouchableOpacity
            onPress={() => {
              void refetch();
            }}
            className="mt-3 py-2"
          >
            <Text className="font-bold text-red-700">Thử lại</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Main Order List */}
      <List
        data={displayedOrders}
        extraData={activeTab}
        keyExtractor={(item) => item.id}
        estimatedItemSize={140}
        renderItem={renderOrderItem}
        isLoading={isLoading}
        refreshing={isRefetching}
        onRefresh={refetch}
        ListEmptyComponent={renderEmptyComponent}
        ListFooterComponent={renderListFooter}
        renderSkeleton={() => <OrderCardShimmer />}
        skeletonCount={3}
        bottomSpacing={100}
        showsVerticalScrollIndicator={false}
      />

      {/* Comprehensive Order Detail Drawer */}
      <OrderDetailDrawer
        order={selectedOrder}
        onClose={() => setSelectedOrder(null)}
        onAccept={handleAcceptOrder}
        onReject={handleRejectOrder}
        onFinish={handleFinishCooking}
        formatVnd={formatVnd}
        loading={isActionLoading}
      />

      {/* Centralized Restaurant Floating Bottom Navigation */}
      <RestaurantBottomNav />
    </SafeAreaView>
  );
}
