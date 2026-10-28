import React, { useState } from "react";
import { View, ScrollView } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { ModernHeader } from "@repo/ui";
import { useRouter } from "expo-router";
import { useAuthStore } from "@repo/store";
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
  const [isStoreOpen, setIsStoreOpen] = useState(true);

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

      <ScrollView showsVerticalScrollIndicator={false} contentContainerClassName="pb-12">
        <StoreStatusToggle
          isOpen={isStoreOpen}
          onToggle={(val) => setIsStoreOpen(val)}
        />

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

        <View className="mt-2">
          {orders.map((order) => (
            <OrderCard
              key={order.id}
              order={order}
              onSelect={() => setSelectedOrder(order)}
              onAccept={() => acceptOrder(order.id)}
              onFinish={() => finishCooking(order.id)}
              formatVnd={formatVnd}
            />
          ))}
        </View>
      </ScrollView>

      <OrderDetailModal
        order={selectedOrder}
        onClose={() => setSelectedOrder(null)}
        formatVnd={formatVnd}
      />
    </SafeAreaView>
  );
}
