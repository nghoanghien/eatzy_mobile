import React from "react";
import { View, ScrollView } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { ModernHeader } from "@repo/ui";
import { useRouter } from "expo-router";
import { useAuthStore } from "@repo/store";
import {
  KpiMetricsGrid,
  RevenueAnalyticsCard,
  useSuperAdminDashboard,
} from "../../src/features/dashboard";
import {
  RecentOrdersTable,
  TopRestaurantsList,
} from "../../src/features/dashboard/components/RecentOrdersTable";

export default function SuperAdminDashboardRoute() {
  const router = useRouter();
  const { logout, user } = useAuthStore();

  const {
    kpis,
    weeklyRevenue,
    recentOrders,
    topRestaurants,
    formatVnd,
  } = useSuperAdminDashboard();

  return (
    <SafeAreaView className="flex-1 bg-dark" edges={["top"]}>
      <ModernHeader
        title="Eatzy Headquarters"
        subtitle={`Trung tâm điều hành • ${user?.name || "Super Admin"}`}
        rightAction={{
          label: "Đăng xuất",
          onPress: () => {
            logout();
            router.replace("/(public)/login");
          },
        }}
      />

      <ScrollView showsVerticalScrollIndicator={false} contentContainerClassName="pb-12">
        <KpiMetricsGrid kpis={kpis} />

        <RevenueAnalyticsCard weeklyRevenue={weeklyRevenue} />

        <RecentOrdersTable orders={recentOrders} formatVnd={formatVnd} />

        <TopRestaurantsList restaurants={topRestaurants} formatVnd={formatVnd} />
      </ScrollView>
    </SafeAreaView>
  );
}
