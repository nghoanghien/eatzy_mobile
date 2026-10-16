import React from "react";
import { Pressable, Text, View } from "react-native";
import { usePathname, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Glass, History, Heart, Home, MotiView, Truck, User, type LucideIcon } from "@repo/ui";
import { useCurrentOrders } from "@/features/orders/hooks/useCurrentOrders";
import { useUIStore } from "@/store/uiStore";

interface BottomNavProps {
  onCurrentOrdersPress: () => void;
  isOrdersOpen?: boolean;
}

interface Tab {
  id: "orders" | "history" | "home" | "favorites" | "profile";
  name: string;
  icon: LucideIcon;
  path?: string;
  action?: () => void;
  isActiveOverride?: boolean;
}

/** Floating glass pill navigation (port of the web `BottomNav` mobile bar). */
export default function BottomNav({ onCurrentOrdersPress, isOrdersOpen }: BottomNavProps) {
  const pathname = usePathname();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { activeOrdersCount } = useCurrentOrders();
  const isVisible = useUIStore((s) => s.isBottomNavVisible);

  const tabs: Tab[] = [
    { id: "orders", name: "Orders", icon: Truck, action: onCurrentOrdersPress, isActiveOverride: isOrdersOpen },
    { id: "history", name: "History", icon: History, path: "/order-history" },
    { id: "home", name: "Home", icon: Home, path: "/home" },
    { id: "favorites", name: "Favorites", icon: Heart, path: "/favorites" },
    { id: "profile", name: "Profile", icon: User, path: "/profile" },
  ];

  return (
    <View
      className="absolute left-2 right-2 z-40"
      style={{ bottom: Math.max(insets.bottom, 8) }}
      pointerEvents="box-none"
    >
      <MotiView
        animate={{ translateY: isVisible ? 0 : 200, opacity: isVisible ? 1 : 0 }}
        transition={{ type: "spring", damping: 20 }}
      >
        <Glass className="flex-row items-center justify-between rounded-[32px] border border-white/40 bg-white/70 backdrop-blur-xl px-2 py-3 overflow-hidden">
          {tabs.map((tab) => {
            const isActive =
              tab.isActiveOverride ??
              (tab.path ? pathname.includes(tab.path) || (tab.path === "/home" && pathname === "/") : false);
            const isHome = tab.id === "home";

            return (
              <Pressable
                key={tab.id}
                onPress={() => (tab.path ? router.replace(tab.path as never) : tab.action?.())}
                className="flex-1 h-[60px] items-center justify-center active:scale-95"
              >
                <MotiView
                  animate={{ scale: isActive || isHome ? 1.1 : 1 }}
                  transition={{ type: "spring", damping: 12 }}
                  className={`items-center justify-center rounded-full ${
                    isHome
                      ? `w-14 h-14 mx-3 ${isActive ? "bg-black" : "bg-white/20"}`
                      : `w-12 h-12 ${isActive ? "bg-black" : ""}`
                  }`}
                >
                  <View>
                    <tab.icon
                      size={isHome ? 28 : 24}
                      strokeWidth={2.5}
                      color={isActive ? "#FFFFFF" : "#9CA3AF"}
                    />
                    {tab.id === "orders" && activeOrdersCount > 0 && (
                      <MotiView
                        key={`orders-badge-${activeOrdersCount}`}
                        from={{ scale: 0.6, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        className="absolute -top-2.5 -right-2.5 min-w-[17px] h-[17px] px-1 rounded-full bg-primary items-center justify-center border border-white/60"
                      >
                        <Text className="text-[9px] leading-[11px] text-black font-black">{activeOrdersCount}</Text>
                      </MotiView>
                    )}
                  </View>
                </MotiView>
                {!isHome && (
                  <Text
                    className="text-[10px] font-bold text-gray-400"
                    style={{ marginTop: isActive ? 4 : -5 }}
                  >
                    {tab.name}
                  </Text>
                )}
              </Pressable>
            );
          })}
        </Glass>
      </MotiView>
    </View>
  );
}
