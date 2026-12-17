import React from "react";
import { View } from "react-native";
import { Redirect, Slot } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { BackdropSource, SessionGuard, SideContext, sileo, useIsTablet } from "@repo/app-ui";
import { useMobileExitGuard } from "@repo/hooks";
import { useAuthStore } from "@repo/store";
import { OverlayBackground, OverlayHost } from "@repo/ui";
import { openTab } from "@/features/navigation/openTab";
import { FIRST_TAB, TABS, type TabId } from "@/features/navigation/tabs";
import { NavBar, useCurrentTab } from "@repo/app-ui/kit";

/** Only from the first page: on the others Back leads there. */
function ExitGuard() {
  const tab = useCurrentTab();
  useMobileExitGuard(tab === FIRST_TAB, () => sileo.warning({ title: "Press back again to exit", duration: 2000 }));
  return null;
}

/** Beside the pages. */
const SIDE = 12;
const WIDE_SIDE = 32;

/** Everything behind the sign in: the pages, and the bar that floats over them. */
export default function ProtectedLayout() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const isTablet = useIsTablet();
  if (!isAuthenticated) return <Redirect href="/login" />;

  return (
    <View className="flex-1 bg-[#F7F7F7]">
      <StatusBar style="dark" />
      <SessionGuard title="Your session has expired" description="Please log in again." />
      <ExitGuard />
      <OverlayBackground>
        <BackdropSource>
          <SideContext.Provider value={isTablet ? WIDE_SIDE : SIDE}>
            <Slot />
          </SideContext.Provider>
        </BackdropSource>
        <NavBar tabs={TABS} onOpen={(id) => openTab(id as TabId)} />
      </OverlayBackground>
      <OverlayHost />
    </View>
  );
}
