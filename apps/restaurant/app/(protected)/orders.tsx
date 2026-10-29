import React from "react";
import { View, Switch, Text } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { ModernHeader, haptic, List, OrderCardShimmer } from "@repo/ui";
import { useRouter } from "expo-router";
import { useAuthStore, useRestaurantStore } from "@repo/store";
import {
  useKeepAwakeSetting,
  useHapticsSetting,
  useSoundSetting,
  useNewOrderAlert,
} from "@repo/hooks";
import { StoreStatusToggle, StoreSummaryBanner } from "../../src/features/store";
import {
  OrderTabs,
  OrderCard,
  OrderDetailModal,
  useRestaurantOrders,
} from "../../src/features/orders";

export default function RestaurantOrdersRoute() {
  const router = useRouter();
  const { logout, user } = useAuthStore();
  const { isStoreOpen, setIsStoreOpen } = useRestaurantStore();
  const { keepAwakeWhenOnline, setKeepAwakeWhenOnline } = useKeepAwakeSetting();
  const { hapticsEnabled, setHapticsEnabled } = useHapticsSetting();
  const { soundEnabled, setSoundEnabled } = useSoundSetting();

  const {
    activeTab,
    setActiveTab,
    orders,
    counts,
    selectedOrder,
    setSelectedOrder,
    acceptOrder,
    finishCooking,
    formatVnd,
  } = useRestaurantOrders();

  // Trigger repeating chime for new orders; stop when handled or viewed
  const { stopAlert } = useNewOrderAlert(orders);

  // Memoized callbacks for stable item props
  const handleSelectOrder = React.useCallback(
    (order: (typeof orders)[0]) => {
      stopAlert();
      setSelectedOrder(order);
    },
    [stopAlert, setSelectedOrder]
  );

  const handleAcceptOrder = React.useCallback(
    (orderId: string) => {
      stopAlert();
      acceptOrder(orderId);
    },
    [stopAlert, acceptOrder]
  );

  const handleFinishCooking = React.useCallback(
    (orderId: string) => {
      finishCooking(orderId);
    },
    [finishCooking]
  );

  const renderOrderItem = React.useCallback(
    ({ item }: { item: (typeof orders)[0] }) => (
      <OrderCard
        order={item}
        onSelect={() => handleSelectOrder(item)}
        onAccept={() => handleAcceptOrder(item.id)}
        onFinish={() => handleFinishCooking(item.id)}
        formatVnd={formatVnd}
      />
    ),
    [handleSelectOrder, handleAcceptOrder, handleFinishCooking, formatVnd]
  );

  const renderHeader = React.useMemo(
    () => (
      <View className="mb-2">
        <StoreStatusToggle
          isOpen={isStoreOpen}
          onToggle={(val) => setIsStoreOpen(val)}
        />

        {/* Tùy chọn giữ màn hình sáng khi quán mở cửa (KDS Mode) */}
        <View className="mx-4 my-2 px-4 py-2.5 bg-dark-card/60 border border-dark-border/50 rounded-2xl flex-row items-center justify-between">
          <View className="flex-1 mr-3">
            <Text className="text-white font-bold text-xs">
              Giữ màn hình KDS luôn sáng khi mở quán
            </Text>
            <Text className="text-gray-400 text-[10px] mt-0.5">
              {keepAwakeWhenOnline
                ? "Màn hình tablet/điện thoại không tự tắt để bếp theo dõi đơn liên tục"
                : "Đang tắt (tiết kiệm pin, thiết bị sẽ tự tắt màn hình)"}
            </Text>
          </View>
          <Switch
            value={keepAwakeWhenOnline}
            onValueChange={setKeepAwakeWhenOnline}
            trackColor={{ false: "#27272A", true: "#84CC16" }}
            thumbColor={keepAwakeWhenOnline ? "#FFFFFF" : "#A1A1AA"}
          />
        </View>

        {/* Tùy chọn rung phản hồi */}
        <View className="mx-4 my-2 px-4 py-2.5 bg-dark-card/60 border border-dark-border/50 rounded-2xl flex-row items-center justify-between">
          <View className="flex-1 mr-3">
            <Text className="text-white font-bold text-xs">
              Rung phản hồi (Haptic Feedback)
            </Text>
            <Text className="text-gray-400 text-[10px] mt-0.5">
              {hapticsEnabled
                ? "Rung nhẹ khi chuyển tab bếp và nhận đơn / hoàn tất món"
                : "Đang tắt (thiết bị sẽ không rung khi tương tác)"}
            </Text>
          </View>
          <Switch
            value={hapticsEnabled}
            onValueChange={(val) => {
              setHapticsEnabled(val);
              if (val) haptic.medium();
            }}
            trackColor={{ false: "#27272A", true: "#84CC16" }}
            thumbColor={hapticsEnabled ? "#FFFFFF" : "#A1A1AA"}
          />
        </View>

        {/* Tùy chọn âm báo đơn mới */}
        <View className="mx-4 my-2 px-4 py-2.5 bg-dark-card/60 border border-dark-border/50 rounded-2xl flex-row items-center justify-between">
          <View className="flex-1 mr-3">
            <Text className="text-white font-bold text-xs">
              Âm báo đơn mới (Sound Alert)
            </Text>
            <Text className="text-gray-400 text-[10px] mt-0.5">
              {soundEnabled
                ? "Chuông lặp to khi có đơn hàng mới (kể cả khi gạt im lặng trên iPhone)"
                : "Đang tắt (bếp sẽ không có chuông kêu khi có đơn mới)"}
            </Text>
          </View>
          <Switch
            value={soundEnabled}
            onValueChange={(val) => {
              setSoundEnabled(val);
              if (val) haptic.medium();
            }}
            trackColor={{ false: "#27272A", true: "#84CC16" }}
            thumbColor={soundEnabled ? "#FFFFFF" : "#A1A1AA"}
          />
        </View>

        <StoreSummaryBanner
          todayRevenue={2840000}
          totalOrders={18}
          formatVnd={formatVnd}
        />

        <OrderTabs
          activeTab={activeTab}
          onTabChange={setActiveTab}
          counts={counts}
        />
      </View>
    ),
    [
      isStoreOpen,
      setIsStoreOpen,
      keepAwakeWhenOnline,
      setKeepAwakeWhenOnline,
      hapticsEnabled,
      setHapticsEnabled,
      soundEnabled,
      setSoundEnabled,
      formatVnd,
      activeTab,
      setActiveTab,
      counts,
    ]
  );

  return (
    <SafeAreaView className="flex-1 bg-dark" edges={["top"]}>
      <ModernHeader
        title={user?.name || "Bếp Nhà Hàng Eatzy"}
        subtitle="Hệ thống điều phối thực đơn"
        rightAction={{
          label: "Đăng xuất",
          onPress: () => {
            logout();
            router.replace("/(public)/login");
          },
        }}
      />

      <List
        data={orders}
        keyExtractor={(item) => item.id}
        estimatedItemSize={210}
        renderItem={renderOrderItem}
        ListHeaderComponent={renderHeader}
        emptyTitle="Chưa có đơn hàng nào"
        emptyDescription="Các đơn hàng mới sẽ xuất hiện tại đây khi khách đặt món"
        renderSkeleton={() => <OrderCardShimmer />}
        skeletonCount={3}
        bottomSpacing={32}
        showsVerticalScrollIndicator={false}
      />

      <OrderDetailModal
        order={selectedOrder}
        onClose={() => setSelectedOrder(null)}
        formatVnd={formatVnd}
      />
    </SafeAreaView>
  );
}
