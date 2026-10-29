import React from "react";
import { Stack, Redirect } from "expo-router";
import { useAuthStore, useDriverStore, useAppSettingsStore } from "@repo/store";
import { useScreenAwake, SCREEN_AWAKE_TAGS } from "@repo/hooks";

export default function ProtectedLayout() {
  const { isAuthenticated } = useAuthStore();
  const isOnline = useDriverStore((state) => state.isOnline);
  const keepAwakeWhenOnline = useAppSettingsStore((state) => state.keepAwakeWhenOnline);

  // Keep screen awake while driver is Online and the setting is enabled
  useScreenAwake(
    isAuthenticated && isOnline && keepAwakeWhenOnline,
    SCREEN_AWAKE_TAGS.DRIVER_ONLINE
  );

  if (!isAuthenticated) {
    return <Redirect href="/(public)/login" />;
  }

  return <Stack screenOptions={{ headerShown: false }} />;
}

