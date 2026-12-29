import React from "react";
import { View } from "react-native";
import { Redirect, Slot } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { BackdropSource, SessionGuard, SideContext, sileo, useCurrentPathname, useIsTablet } from "@repo/app-ui";
import { NavBar, useCurrentTab } from "@repo/app-ui/kit";
import { LiveSocket } from "@repo/app-ui/live";
import { useMobileExitGuard } from "@repo/hooks";
import { useAuthStore } from "@repo/store";
import { OverlayBackground, OverlayHost } from "@repo/ui";
import { HomeOverlay } from "@/features/home/HomeOverlay";
import { DriverLive } from "@/features/live/DriverLive";
import { MessageAlerts } from "@/features/live/MessageAlerts";
import { LiveMessages } from "@/features/live/MessagesPage";
import { openTab } from "@/features/navigation/openTab";
import { FIRST_TAB, TABS, type TabId } from "@/features/navigation/tabs";
import { DriverHeader } from "@/features/navigation/DriverHeader";
import { OnDuty } from "@/features/online/OnDuty";

/** Only from the first page: on the others Back leads there. */
function ExitGuard({ isOnTabs }: { isOnTabs: boolean }) {
  const tab = useCurrentTab();
  useMobileExitGuard(isOnTabs && tab === FIRST_TAB, () =>
    sileo.warning({ title: "Press back again to exit", duration: 2000 }),
  );
  return null;
}

/** How often the glass over the map takes in what has moved below it. */
const GLASS_MS = 100;

/** Beside the pages. */
const SIDE = 12;
const WIDE_SIDE = 32;

/** Everything behind the sign in: the pages, and the header and the bar that float over them. */
export default function ProtectedLayout() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const isOnTabs = useCurrentPathname() !== "/messages";
  const isTablet = useIsTablet();
  if (!isAuthenticated) return <Redirect href="/login" />;

  return (
    <LiveSocket language="en">
      <View className="flex-1 bg-[#F7F7F7]">
        <StatusBar style="dark" />
        <SessionGuard title="Your session has expired" description="Please log in again." />
        <ExitGuard isOnTabs={isOnTabs} />
        <MessageAlerts />
        <LiveMessages />
        <OnDuty />
        <DriverLive />
        <OverlayBackground>
          <BackdropSource refreshMs={GLASS_MS}>
            <SideContext.Provider value={isTablet ? WIDE_SIDE : SIDE}>
              <Slot />
            </SideContext.Provider>
          </BackdropSource>
          {isOnTabs ? (
            <>
              <HomeOverlay />
              <DriverHeader />
              <NavBar tabs={TABS} mainId={FIRST_TAB} onOpen={(id) => openTab(id as TabId)} />
            </>
          ) : null}
        </OverlayBackground>
        <OverlayHost />
      </View>
    </LiveSocket>
  );
}
