import React, { useRef, useEffect } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { usePathname, useRouter } from "expo-router";
import Animated, {
  useAnimatedStyle,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import {
  ShoppingCart,
  UtensilsCrossed,
  History,
  Star,
  Store,
  BarChart3,
  Wallet,
  User,
  cn,
  haptic,
  toast,
} from "@repo/ui";
import { useBottomNav } from "../context/BottomNavContext";
import { RestaurantNavTabId } from "../types/navigation.types";
import { useRestaurantOrders } from "../../orders/hooks/useRestaurantOrders";

interface TabItemConfig {
  id: RestaurantNavTabId;
  label: string;
  icon: any;
  route: string;
}

const TABS: TabItemConfig[] = [
  { id: "orders", label: "Đơn hàng", icon: ShoppingCart, route: "/orders" },
  { id: "menu", label: "Thực đơn", icon: UtensilsCrossed, route: "/menu" },
  { id: "history", label: "Lịch sử", icon: History, route: "/history" },
  { id: "reviews", label: "Đánh giá", icon: Star, route: "/reviews" },
  { id: "store", label: "Cửa hàng", icon: Store, route: "/store" },
  { id: "reports", label: "Báo cáo", icon: BarChart3, route: "/reports" },
  { id: "wallet", label: "Ví", icon: Wallet, route: "/wallet" },
  { id: "profile", label: "Tài khoản", icon: User, route: "/profile" },
];

export interface RestaurantBottomNavProps {
  pendingOrdersCount?: number;
}

export const RestaurantBottomNav: React.FC<RestaurantBottomNavProps> = ({
  pendingOrdersCount: propPendingCount,
}) => {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const pathname = usePathname();
  const scrollViewRef = useRef<ScrollView>(null);
  const { isVisible, activeTab, setActiveTab } = useBottomNav();
  const { counts } = useRestaurantOrders();

  const pendingOrdersCount = propPendingCount ?? counts.pending;

  // Detect current route
  const currentTabId: RestaurantNavTabId = React.useMemo(() => {
    if (pathname.includes("menu")) return "menu";
    if (pathname.includes("history")) return "history";
    if (pathname.includes("reviews")) return "reviews";
    if (pathname.includes("store")) return "store";
    if (pathname.includes("reports")) return "reports";
    if (pathname.includes("wallet")) return "wallet";
    if (pathname.includes("profile")) return "profile";
    return "orders";
  }, [pathname]);

  const animatedContainerStyle = useAnimatedStyle(() => {
    return {
      transform: [
        {
          translateY: withSpring(isVisible ? 0 : 120, {
            damping: 22,
            stiffness: 150,
          }),
        },
      ],
      opacity: withTiming(isVisible ? 1 : 0, { duration: 250 }),
    };
  }, [isVisible]);

  const handleTabPress = (tab: TabItemConfig) => {
    haptic.selection();
    setActiveTab(tab.id);

    if (tab.id === "orders") {
      router.replace("/orders");
    } else {
      router.push(tab.route as any);
    }
  };

  return (
    <Animated.View
      style={[
        {
          position: "absolute",
          left: 10,
          right: 10,
          bottom: Math.max(insets.bottom, 8),
          zIndex: 50,
        },
        animatedContainerStyle,
      ]}
      pointerEvents={isVisible ? "auto" : "none"}
    >
      {/* Frosted Glass Pill matching eatzy_frontend/apps/restaurant/src/components/BottomNav.tsx */}
      <View
        style={{
          shadowColor: "#000",
          shadowOffset: { width: 0, height: 8 },
          shadowOpacity: 0.12,
          shadowRadius: 24,
          elevation: 12,
          backgroundColor: "rgba(255, 255, 255, 0.94)",
          borderColor: "rgba(255, 255, 255, 0.7)",
          borderWidth: 1,
        }}
        className="rounded-[32px] px-1.5 py-1 flex-row items-center overflow-hidden"
      >
        <ScrollView
          ref={scrollViewRef}
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{
            alignItems: "center",
            paddingHorizontal: 4,
          }}
          className="flex-row py-1 w-full"
        >
          {TABS.map((tab) => {
            const isActive = tab.id === currentTabId;
            const isOrders = tab.id === "orders";
            const Icon = tab.icon;

            return (
              <TouchableOpacity
                key={tab.id}
                activeOpacity={0.85}
                onPress={() => handleTabPress(tab)}
                className="items-center justify-center px-1.5 h-[64px] flex-shrink-0"
              >
                {/* Orders Hero Center Button Style */}
                {isOrders ? (
                  <View
                    style={
                      isActive
                        ? {
                            backgroundColor: "#000000",
                            shadowColor: "#000",
                            shadowOffset: { width: 0, height: 4 },
                            shadowOpacity: 0.3,
                            shadowRadius: 8,
                            elevation: 6,
                          }
                        : {
                            backgroundColor: "rgba(255, 255, 255, 0.6)",
                            borderColor: "rgba(255, 255, 255, 0.8)",
                            borderWidth: 1,
                          }
                    }
                    className="w-14 h-14 mx-2 rounded-full items-center justify-center relative"
                  >
                    <Icon
                      size={26}
                      color={isActive ? "#FFFFFF" : "#9CA3AF"}
                      strokeWidth={2.5}
                    />

                    {/* Pending badge if any */}
                    {pendingOrdersCount > 0 ? (
                      <View className="absolute -top-1 -right-1 bg-yellow-400 px-1.5 py-0.5 rounded-full border border-black min-w-[18px] h-[18px] items-center justify-center shadow-sm">
                        <Text className="text-[10px] font-black text-black leading-none">
                          {pendingOrdersCount}
                        </Text>
                      </View>
                    ) : null}
                  </View>
                ) : (
                  // Secondary Navigation Tabs with circle & label below
                  <View className="items-center justify-center w-[58px]">
                    <View
                      style={
                        isActive
                          ? {
                              backgroundColor: "#000000",
                              shadowColor: "#000",
                              shadowOffset: { width: 0, height: 2 },
                              shadowOpacity: 0.25,
                              shadowRadius: 4,
                              elevation: 3,
                            }
                          : { backgroundColor: "transparent" }
                      }
                      className="w-11 h-11 rounded-full items-center justify-center"
                    >
                      <Icon
                        size={21}
                        color={isActive ? "#FFFFFF" : "#9CA3AF"}
                        strokeWidth={2.5}
                      />
                    </View>
                    <Text
                      className={cn(
                        "text-[10px] font-bold whitespace-nowrap",
                        isActive ? "mt-0.5 text-black font-extrabold" : "-mt-0.5 text-gray-400"
                      )}
                      numberOfLines={1}
                    >
                      {tab.label}
                    </Text>
                  </View>
                )}
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>
    </Animated.View>
  );
};

export default RestaurantBottomNav;
