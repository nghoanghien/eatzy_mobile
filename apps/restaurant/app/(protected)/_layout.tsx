import React from "react";
import { Stack, Redirect } from "expo-router";
import { useAppSettingsStore } from "@repo/store";
import {
  useRestaurantSession,
  useRestaurantIdentity,
} from "../../src/features/auth";
import { useScreenAwake, SCREEN_AWAKE_TAGS } from "@repo/hooks";
import { BottomNavProvider } from "../../src/features/navigation";

export default function ProtectedLayout() {
  const { status, user, epoch } = useRestaurantSession();
  const isAuthenticated =
    status === "authenticated" && user?.role.name === "RESTAURANT";
  const { isStoreOpen } = useRestaurantIdentity();
  const keepAwakeWhenOnline = useAppSettingsStore(
    (state) => state.keepAwakeWhenOnline,
  );

  // Keep screen awake while restaurant is OPEN (KDS mode) and setting is enabled
  useScreenAwake(
    isAuthenticated && isStoreOpen && keepAwakeWhenOnline,
    SCREEN_AWAKE_TAGS.RESTAURANT_KDS_OPEN,
  );

  if (!isAuthenticated) {
    return <Redirect href="/(public)/login" />;
  }

  return (
    <BottomNavProvider key={epoch}>
      <Stack
        screenOptions={{
          headerShown: false,
          animation: "none",
          contentStyle: { backgroundColor: "#F7F7F7" },
        }}
      >
        <Stack.Screen name="orders" />
        <Stack.Screen name="menu" />
        <Stack.Screen name="history" />
        <Stack.Screen name="reviews" />
        <Stack.Screen name="store" />
        <Stack.Screen name="reports" />
        <Stack.Screen name="wallet" />
        <Stack.Screen name="profile" />
      </Stack>
    </BottomNavProvider>
  );
}
