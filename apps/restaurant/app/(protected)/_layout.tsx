import React from "react";
import { Stack, Redirect } from "expo-router";
import { useAuthStore, useRestaurantStore, useAppSettingsStore } from "@repo/store";
import { useScreenAwake, SCREEN_AWAKE_TAGS } from "@repo/hooks";

export default function ProtectedLayout() {
  const { isAuthenticated } = useAuthStore();
  const isStoreOpen = useRestaurantStore((state) => state.isStoreOpen);
  const keepAwakeWhenOnline = useAppSettingsStore((state) => state.keepAwakeWhenOnline);

  // Keep screen awake while restaurant is OPEN (KDS mode) and setting is enabled
  useScreenAwake(
    isAuthenticated && isStoreOpen && keepAwakeWhenOnline,
    SCREEN_AWAKE_TAGS.RESTAURANT_KDS_OPEN
  );

  if (!isAuthenticated) {
    return <Redirect href="/(public)/login" />;
  }

  return <Stack screenOptions={{ headerShown: false }} />;
}

