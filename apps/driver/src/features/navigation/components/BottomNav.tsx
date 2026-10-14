import React from "react";
import { Pressable, Text, View } from "react-native";
import { usePathname, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  Glass,
  History,
  Home,
  MotiView,
  Settings,
  User,
  Wallet,
  haptic,
  type LucideIcon,
} from "@repo/ui";
import { useUIStore } from "@/store/uiStore";

interface Tab {
  id: "history" | "wallet" | "home" | "settings" | "profile";
  name: string;
  icon: LucideIcon;
  path: string;
}

const TABS: Tab[] = [
  { id: "history", name: "History", icon: History, path: "/history" },
  { id: "wallet", name: "Wallet", icon: Wallet, path: "/wallet" },
  { id: "home", name: "Home", icon: Home, path: "/home" },
  { id: "settings", name: "Settings", icon: Settings, path: "/settings" },
  { id: "profile", name: "Profile", icon: User, path: "/profile" },
];

/** Floating glass pill navigation (port of the web driver `(normal)/layout.tsx` bar, aligned with `app-customer`). */
export default function BottomNav() {
  const pathname = usePathname();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const isVisible = useUIStore((s) => s.isBottomNavVisible);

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
          {TABS.map((tab) => {
            const isActive =
              tab.path === "/home"
                ? pathname === "/home" || pathname === "/"
                : pathname.includes(tab.path);
            const isHome = tab.id === "home";

            return (
              <Pressable
                key={tab.id}
                accessibilityRole="tab"
                accessibilityState={{ selected: isActive }}
                accessibilityLabel={tab.name}
                onPress={() => {
                  if (!isActive) {
                    haptic.selection();
                    router.replace(tab.path as never);
                  }
                }}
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
                  <tab.icon
                    size={isHome ? 28 : 24}
                    strokeWidth={2.5}
                    color={isActive ? "#FFFFFF" : "#9CA3AF"}
                  />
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
