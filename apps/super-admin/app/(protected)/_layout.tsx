import React, { useEffect, useMemo } from "react";
import { View } from "react-native";
import { Redirect, Slot } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { BackdropSource, SessionGuard, SideContext, sileo, useIsTablet } from "@repo/app-ui";
import { useMobileExitGuard } from "@repo/hooks";
import { useAuthStore } from "@repo/store";
import { OverlayBackground, OverlayHost } from "@repo/ui";
import { NavBar, openPage, useCurrentTab } from "@repo/app-ui/kit";
import { isAdminAccount } from "@/features/auth/access";
import { AccessWatch } from "@/features/auth/AccessWatch";
import { tabOf } from "@/features/navigation/tabs";
import { usePages } from "@/features/navigation/usePages";

/** Only from the first page: on the others Back leads there. */
function ExitGuard() {
  const tab = useCurrentTab();
  const { first } = usePages();
  useMobileExitGuard(tab === first, () => sileo.warning({ title: "Press back again to exit", duration: 2000 }));
  return null;
}

/** Only the pages of this admin. Somebody who loses one while it is open is taken off it. */
function AdminMenu() {
  const tab = useCurrentTab();
  const { pages, first } = usePages();
  const tabs = useMemo(() => pages.map(tabOf), [pages]);
  const isAllowed = tabs.some(({ id }) => id === tab);
  useEffect(() => {
    if (!isAllowed) openPage(first);
  }, [first, isAllowed]);
  return <NavBar key={pages.join()} tabs={tabs} onOpen={openPage} />;
}

/** Beside the pages. */
const SIDE = 12;
const WIDE_SIDE = 32;

/** Everything behind the sign in: the pages, and the bar that floats over them. */
export default function ProtectedLayout() {
  const isSignedIn = useAuthStore((s) => s.isAuthenticated && isAdminAccount(s.user));
  const isTablet = useIsTablet();
  if (!isSignedIn) return <Redirect href="/login" />;

  return (
    <View className="flex-1 bg-[#F7F7F7]">
      <StatusBar style="dark" />
      <SessionGuard title="Your session has expired" description="Please log in again." />
      <AccessWatch />
      <ExitGuard />
      <OverlayBackground>
        <BackdropSource>
          <SideContext.Provider value={isTablet ? WIDE_SIDE : SIDE}>
            <Slot />
          </SideContext.Provider>
        </BackdropSource>
        <AdminMenu />
      </OverlayBackground>
      <OverlayHost />
    </View>
  );
}
