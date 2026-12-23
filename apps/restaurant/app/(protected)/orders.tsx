import React, {
  useMemo,
  useCallback,
  useState,
  useRef,
  useEffect,
  useSyncExternalStore,
} from "react";
import { useLocalSearchParams } from "expo-router";
import { View, Text, TouchableOpacity } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  cn,
  List,
  OrderCardShimmer,
  SwipeToConfirm,
  Power,
  ClipboardList,
  ChefHat,
  Bike,
  CheckCircle2,
  toast,
} from "@repo/ui";
import { formatVnd, getErrorMessage } from "@repo/lib";
import {
  useRestaurantIdentity,
  useRestaurantSession,
} from "../../src/features/auth";
import {
  restaurantApi,
  restaurantSession,
  restaurantEvents,
} from "../../src/services/restaurant-api";
import { RejectReasonSheet } from "../../src/features/orders/components/RejectReasonSheet";
import {
  OrderTabs,
  OrderCard,
  OrderDetailDrawer,
  useRestaurantOrders,
  RestaurantOrder,
  RestaurantTab,
} from "../../src/features/orders";
import { RestaurantBottomNav } from "../../src/features/navigation";
import { RestaurantNotificationBell } from "../../src/features/notifications/RestaurantNotificationBell";
import { silenceRestaurantAlerts } from "../../src/features/sync/alerts";

type PendingAction =
  | { kind: "accept" | "ready" | "reject"; id: string; reason?: string }
  | { kind: "store"; open: boolean };

export default function RestaurantOrdersRoute() {
  const params = useLocalSearchParams<{ orderId?: string }>();
  const connection = useSyncExternalStore(
    restaurantEvents.subscribeState,
    restaurantEvents.getSnapshot,
    restaurantEvents.getSnapshot,
  );
  const { epoch } = useRestaurantSession();
  const current = () => restaurantSession.getSnapshot().epoch === epoch;
  const identity = useRestaurantIdentity();
  const { isStoreOpen, refetch: refetchIdentity } = identity;

  // Screen UI state
  const [activeTab, setActiveTab] = useState<RestaurantTab>("pending");
  const [selectedId, setSelectedId] = useState<string>();
  useEffect(() => {
    if (
      typeof params.orderId === "string" &&
      /^[1-9]\d*$/.test(params.orderId) &&
      Number.isSafeInteger(Number(params.orderId))
    ) {
      silenceRestaurantAlerts();
      setSelectedId(params.orderId);
    }
  }, [params.orderId, epoch]);
  const [rejectId, setRejectId] = useState<string>();
  const [action, setAction] = useState<PendingAction | null>(null);
  const [working, setWorking] = useState(false);
  const busy = useRef(false);
  const [showOther, setShowOther] = useState(false);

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
    selectedOrder,
    detailError,
    detailLoading,
    otherOrders,
    total,
    hasNextPage,
    loadMore,
    isFetchingNextPage,
  } = useRestaurantOrders(selectedId);

  // Orders filtered by the active operational tab
  const displayedOrders = useMemo(() => {
    if (showOther) return otherOrders;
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
  }, [
    activeTab,
    pendingOrders,
    inProgressOrders,
    waitingDriverOrders,
    orders,
    showOther,
    otherOrders,
  ]);

  const handleToggleStore = () => {
    if (!identity.restaurant || working) return;
    setAction({ kind: "store", open: !isStoreOpen });
  };

  const completeAction = async () => {
    if (!action || busy.current || !current()) return;
    busy.current = true;
    silenceRestaurantAlerts();
    setWorking(true);
    try {
      if (action.kind === "store") {
        await restaurantApi.restaurant.setOpen(action.open);
        if (current()) {
          await refetchIdentity();
          if (current()) toast.success("Đã cập nhật trạng thái quán.");
        }
      } else {
        await (action.kind === "accept"
          ? acceptOrder(action.id)
          : action.kind === "ready"
            ? finishCooking(action.id)
            : rejectOrder(action.id, action.reason ?? ""));
      }
    } catch (failure) {
      if (current()) {
        await refetchIdentity();
        if (
          current() &&
          !(failure instanceof Error && failure.name === "CanceledError")
        )
          toast.error(getErrorMessage(failure));
      }
    } finally {
      busy.current = false;
      if (current()) {
        setWorking(false);
        setAction(null);
      }
    }
  };

  const handleSelectOrder = useCallback(
    (order: RestaurantOrder) => {
      if (!busy.current && !action) {
        silenceRestaurantAlerts();
        setSelectedId(order.id);
      }
    },
    [action],
  );

  const handleAcceptOrder = useCallback((orderId: string) => {
    setSelectedId(undefined);
    setAction({ kind: "accept", id: orderId });
  }, []);

  const handleRejectOrder = useCallback((orderId: string) => {
    setSelectedId(undefined);
    setRejectId(orderId);
  }, []);

  const handleFinishCooking = useCallback((orderId: string) => {
    setSelectedId(undefined);
    setAction({ kind: "ready", id: orderId });
  }, []);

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
    if (hasNextPage)
      return (
        <TouchableOpacity
          onPress={loadMore}
          disabled={isFetchingNextPage}
          className="p-5 items-center"
        >
          <Text className="font-bold text-gray-900">
            {isFetchingNextPage ? "Đang tải…" : "Tải thêm đơn"}
          </Text>
        </TouchableOpacity>
      );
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
  }, [displayedOrders.length, hasNextPage, isFetchingNextPage, loadMore]);

  return (
    <SafeAreaView className="flex-1 bg-[#F7F7F7]" edges={["top"]}>
      {/* Header - Matching eatzy_frontend exactly */}
      <View className="px-5 pt-3 pb-2 bg-[#F7F7F7]">
        <View className="flex-row items-center justify-between">
          <View className="flex-row items-center flex-1">
            <RestaurantNotificationBell />
            <View>
              <Text className="text-2xl font-anton font-bold text-gray-900 uppercase tracking-tight">
                ĐƠN BẾP
              </Text>
              <Text className="text-xs text-gray-500">
                {connection === "connected" ? "Đang đồng bộ" : "Đối soát HTTP"}
              </Text>
            </View>
          </View>

          <TouchableOpacity
            activeOpacity={0.85}
            onPress={handleToggleStore}
            disabled={!identity.restaurant || working || identity.isError}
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
              {!identity.restaurant
                ? "Đang tải…"
                : identity.isError
                  ? "Chưa xác định"
                  : isStoreOpen
                    ? "Open"
                    : "Closed"}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Status Tabs: Pending, In Progress, Waiting */}
      <OrderTabs
        activeTab={activeTab}
        onTabChange={(tab) => {
          setActiveTab(tab);
          setShowOther(false);
        }}
        counts={counts}
      />

      <View className="px-5 py-2 flex-row justify-between">
        <Text className="text-xs text-gray-500">
          Đã tải {orders.length}
          {total !== undefined ? `/${total}` : ""} đơn · số tab theo dữ liệu đã
          tải
        </Text>
        <TouchableOpacity onPress={() => setShowOther(!showOther)}>
          <Text className="text-xs text-blue-700">
            {showOther
              ? "Về đơn bếp"
              : `Đang giao / khác (${otherOrders.length})`}
          </Text>
        </TouchableOpacity>
      </View>

      {action && (
        <View className="mx-5 my-2 p-4 bg-white rounded-3xl gap-3">
          <Text className="text-lg font-bold text-gray-900">
            {action.kind === "store"
              ? action.open
                ? "Mở quán?"
                : "Đóng quán?"
              : `${action.kind === "accept" ? "Nhận" : action.kind === "ready" ? "Xong món" : "Từ chối"} đơn #${action.id}?`}
          </Text>
          {action.kind === "reject" && (
            <Text className="text-gray-600">{action.reason}</Text>
          )}
          <SwipeToConfirm
            key={JSON.stringify(action)}
            onComplete={() => {
              void completeAction();
            }}
            disabled={working}
            isLoading={working}
            text="Vuốt để xác nhận"
          />
          <TouchableOpacity
            disabled={working}
            onPress={() => setAction(null)}
            className="p-3 items-center"
          >
            <Text className="text-gray-900">Hủy</Text>
          </TouchableOpacity>
        </View>
      )}

      {(detailLoading || detailError) && selectedId && (
        <TouchableOpacity
          onPress={() => {
            void refetch();
          }}
          className="mx-5 p-3"
        >
          <Text className="text-red-700">
            {detailLoading
              ? "Đang tải chi tiết…"
              : "Không tải được chi tiết. Nhấn thử lại."}
          </Text>
        </TouchableOpacity>
      )}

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
      <View style={{ flex: 1 }}>
        <List
          data={displayedOrders}
          extraData={activeTab}
          keyExtractor={(item) => item.id}
          estimatedItemSize={140}
          renderItem={renderOrderItem}
          isLoading={isLoading}
          refreshing={isRefetching}
          onRefresh={refetch}
          ListEmptyComponent={
            isError ? (
              <View />
            ) : showOther ? (
              <View className="p-8">
                <Text className="text-gray-500">
                  Chưa có đơn đang giao hoặc trạng thái khác trong dữ liệu đã
                  tải.
                </Text>
              </View>
            ) : (
              renderEmptyComponent
            )
          }
          ListFooterComponent={renderListFooter}
          renderSkeleton={() => <OrderCardShimmer />}
          skeletonCount={3}
          bottomSpacing={100}
          showsVerticalScrollIndicator={false}
        />
      </View>

      {/* Comprehensive Order Detail Drawer */}
      <OrderDetailDrawer
        order={selectedOrder}
        onClose={() => setSelectedId(undefined)}
        onAccept={handleAcceptOrder}
        onReject={handleRejectOrder}
        onFinish={handleFinishCooking}
        formatVnd={formatVnd}
        loading={isActionLoading}
        stale={Boolean(detailError)}
      />
      {rejectId && (
        <RejectReasonSheet
          key={rejectId}
          visible
          orderId={rejectId}
          onClose={() => setRejectId(undefined)}
          onConfirmReject={(reason) => {
            setAction({ kind: "reject", id: rejectId, reason });
            setRejectId(undefined);
          }}
        />
      )}

      {/* Centralized Restaurant Floating Bottom Navigation */}
      <RestaurantBottomNav />
    </SafeAreaView>
  );
}
