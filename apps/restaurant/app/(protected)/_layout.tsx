import React, { useEffect, useState } from "react";
import { AppState, View } from "react-native";
import { Redirect, Slot } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { BackdropSource, sileo, SideContext, useIsTablet } from "@repo/app-ui";
import { NavBar, openPage, useCurrentTab } from "@repo/app-ui/kit";
import { SCREEN_AWAKE_TAGS, useMobileExitGuard, useScreenAwake } from "@repo/hooks";
import { useAppSettingsStore } from "@repo/store";
import { OverlayBackground, OverlayHost } from "@repo/ui";
import { useRestaurantIdentity } from "@/features/auth/hooks/useRestaurantIdentity";
import { useRestaurantSession } from "@/features/auth/hooks/useRestaurantSession";
import { RestaurantLive } from "@/features/live/RestaurantLive";
import { StoreGate } from "@/features/navigation/StoreGate";
import { FIRST_TAB } from "@/features/navigation/tabs";
import { useStoreTabs } from "@/features/navigation/useStoreTabs";
import { InboxSheet } from "@/features/notifications/InboxSheet";
import { RestaurantSyncBoundary } from "@/features/sync/RestaurantSyncBoundary";

/** Only from the first page: on the others Back leads there. */
function ExitGuard() {
  const tab = useCurrentTab();
  useMobileExitGuard(tab === FIRST_TAB, () => sileo.warning({ title: "Press back again to exit", duration: 2000 }));
  return null;
}

/** The phone on the counter stays on while the store is open. */
function KeepAwake() {
  const { isStoreOpen } = useRestaurantIdentity();
  const isWanted = useAppSettingsStore((s) => s.keepAwakeWhenOnline);
  const [isInFront, setIsInFront] = useState(AppState.currentState === "active");
  useEffect(() => {
    const listener = AppState.addEventListener("change", (state) => setIsInFront(state === "active"));
    return () => listener.remove();
  }, []);
  useScreenAwake(isInFront && isStoreOpen && isWanted, SCREEN_AWAKE_TAGS.RESTAURANT_KDS_OPEN);
  return null;
}

/** Only the pages the person may open. Somebody who gets another role on one of the others is taken off it. */
function StoreMenu() {
  const tabs = useStoreTabs();
  const tab = useCurrentTab();
  const isAllowed = tabs.some(({ id }) => id === tab);
  useEffect(() => {
    if (!isAllowed) openPage(FIRST_TAB);
  }, [isAllowed]);
  return <NavBar key={tabs.map(({ id }) => id).join()} tabs={tabs} onOpen={openPage} />;
}

/** Beside the pages. */
const SIDE = 12;
const WIDE_SIDE = 32;

/** Everything behind the sign in: the pages, and the bar that floats over them. */
export default function ProtectedLayout() {
  const { status, user, epoch } = useRestaurantSession();
  const isTablet = useIsTablet();
  if (status !== "authenticated" || user?.role.name !== "RESTAURANT") return <Redirect href="/login" />;

  return (
    <StoreGate key={epoch}>
      <RestaurantSyncBoundary>
        <View className="flex-1 bg-[#F7F7F7]">
          <StatusBar style="dark" />
          <KeepAwake />
          <RestaurantLive />
          <ExitGuard />
          <OverlayBackground>
            <BackdropSource>
              <SideContext.Provider value={isTablet ? WIDE_SIDE : SIDE}>
                <Slot />
              </SideContext.Provider>
            </BackdropSource>
            <StoreMenu />
            <InboxSheet />
          </OverlayBackground>
          <OverlayHost />
        </View>
      </RestaurantSyncBoundary>
    </StoreGate>
  );
}
