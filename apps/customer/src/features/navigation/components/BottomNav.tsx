import React from "react";
import { Pressable, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { useCurrentPathname } from "@/hooks/useCurrentPathname";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Glass, History, Heart, Home, MotiView, Truck, User, type LucideIcon } from "@repo/ui";
import { useCurrentOrders } from "@/features/orders/hooks/useCurrentOrders";
import { useUIStore } from "@/store/uiStore";

interface BottomNavProps {
  onCurrentOrdersPress: () => void;
  isOrdersOpen?: boolean;
  /** The page has no bottom bar. */
  hidden?: boolean;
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
function BottomNav({ onCurrentOrdersPress, isOrdersOpen, hidden = false }: BottomNavProps) {
  const pathname = useCurrentPathname();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { activeOrdersCount } = useCurrentOrders();
  const isShown = useUIStore((s) => s.isBottomNavVisible);
  const isVisible = isShown && !hidden;
  // The web bar has no fill of its own, only the blurred page behind it. Android gets the colour that blur gives.
  const isOverPhoto = pathname === "/home" || pathname === "/";

  // Home stays underneath the other tabs, which replace each other: building it again takes over a second
  const openTab = (path: string) => {
    if (path === "/home") router.dismissTo("/home");
    else if (isOverPhoto) router.push(path as never);
    else if (path !== pathname) router.replace(path as never);
  };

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
      pointerEvents={isVisible ? "box-none" : "none"}
    >
      <MotiView
        from={{ translateY: 100, opacity: 0 }}
        animate={{ translateY: isVisible ? 0 : 200, opacity: isVisible ? 1 : 0 }}
        transition={{ type: "spring", damping: 20, opacity: { type: "timing", duration: 300 } }}
        className="rounded-[32px]"
        style={{ boxShadow: "0 8px 32px rgba(0,0,0,0.12)" }}
      >
        <Glass
          tint={isOverPhoto ? "dark" : "light"}
          className="flex-row items-center justify-between rounded-[32px] border border-white/20 backdrop-blur-xl px-2 py-3 overflow-hidden"
          androidClassName={isOverPhoto ? "bg-[#1C1A18]/80" : "bg-[#F7F7F7]/[0.98] border-black/5"}
        >
          {tabs.map((tab) => {
            const isActive =
              tab.isActiveOverride ??
              (tab.path ? pathname.includes(tab.path) || (tab.path === "/home" && pathname === "/") : false);
            const isHome = tab.id === "home";

            return (
              <Pressable
                key={tab.id}
                onPress={() => (tab.path ? openTab(tab.path) : tab.action?.())}
                className="flex-1 h-[60px] items-center justify-center active:scale-[0.94]"
              >
                <MotiView
                  animate={{ scale: isActive || isHome ? 1.1 : 1 }}
                  transition={{ type: "timing", duration: 300 }}
                  className={`items-center justify-center rounded-full ${
                    isHome
                      ? `w-14 h-14 mx-3 ${isActive ? "bg-black" : "bg-white/20"}`
                      : `w-12 h-12 ${isActive ? "bg-black" : ""}`
                  }`}
                >
                  <View>
                    <tab.icon size={isHome ? 28 : 24} strokeWidth={2.5} color={isActive ? "#FFFFFF" : "#9CA3AF"} />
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
                  <Text className="text-[10px] font-bold text-gray-400" style={{ marginTop: isActive ? 4 : -5 }}>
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

export default React.memo(BottomNav);
