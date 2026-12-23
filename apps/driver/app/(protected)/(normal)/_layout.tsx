import React, { useEffect } from "react";
import { View } from "react-native";
import { Stack, usePathname } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useMobileExitGuard } from "@repo/hooks";
import DriverHeader from "@/features/layout/components/DriverHeader";
import BottomNav from "@/features/navigation/components/BottomNav";
import { useUIStore } from "@/store/uiStore";

/**
 * Authenticated shell shared by every "normal" driver page (web: `(protected)/(normal)/layout.tsx`).
 * Owns the floating DriverHeader and floating BottomNav.
 */
export default function NormalLayout() {
  const pathname = usePathname();

  const isHeaderVisible = useUIStore((s) => s.isHeaderVisible);
  const setHeaderVisible = useUIStore((s) => s.setHeaderVisible);
  const setBottomNavVisible = useUIStore((s) => s.setBottomNavVisible);

  const isHome = pathname === "/home" || pathname === "/";
  const isMessages = pathname.startsWith("/messages");

  useMobileExitGuard(isHome);

  // Restore chrome visibility when navigating to a new page
  useEffect(() => {
    setHeaderVisible(true);
    setBottomNavVisible(true);
  }, [pathname, setHeaderVisible, setBottomNavVisible]);

  return (
    <View className="flex-1 bg-[#F7F7F7]">
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerShown: false,
          animation: "fade",
          contentStyle: { backgroundColor: "#F7F7F7" },
        }}
      />

      <DriverHeader visible={isHeaderVisible} />

      {!isMessages && <BottomNav />}
    </View>
  );
}
