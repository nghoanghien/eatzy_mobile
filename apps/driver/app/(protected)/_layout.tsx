import React from "react";
import { Stack, Redirect } from "expo-router";
import { useAuthStore, useDriverStore, useAppSettingsStore } from "@repo/store";
import { useScreenAwake, SCREEN_AWAKE_TAGS } from "@repo/hooks";

/** Auth guard for every signed-in driver route (web: `(protected)` group + middleware). */
export default function ProtectedLayout() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const isOnline = useDriverStore((s) => s.isOnline);
  const keepAwakeWhenOnline = useAppSettingsStore((s) => s.keepAwakeWhenOnline);

  // Keep screen awake while driver is Online and the setting is enabled
  useScreenAwake(
    isAuthenticated && isOnline && keepAwakeWhenOnline,
    SCREEN_AWAKE_TAGS.DRIVER_ONLINE
  );

  if (!isAuthenticated) {
    return <Redirect href="/(public)/login" />;
  }

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(normal)" />
      <Stack.Screen name="chat" options={{ animation: "slide_from_right" }} />
    </Stack>
  );
}
