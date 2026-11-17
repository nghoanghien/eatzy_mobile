import React, { useEffect, useState } from "react";
import { View, AppState } from "react-native";
import { Stack, Redirect } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useAppSettingsStore } from "@repo/store";
import {
  useRestaurantSession,
  useRestaurantIdentity,
} from "../../src/features/auth";
import { useScreenAwake, SCREEN_AWAKE_TAGS } from "@repo/hooks";
import { BottomNavProvider } from "../../src/features/navigation";
import { RestaurantSyncBoundary } from "../../src/features/sync/RestaurantSyncBoundary";
import { RestaurantConnectivityBanner } from "../../src/features/sync/RestaurantConnectivityBanner";

export default function ProtectedLayout() {
  const { status, user, epoch } = useRestaurantSession();
  const isAuthenticated =
    status === "authenticated" && user?.role.name === "RESTAURANT";
  const { isStoreOpen } = useRestaurantIdentity();
  const [foreground, setForeground] = useState(
    AppState.currentState === "active",
  );
  useEffect(() => {
    const listener = AppState.addEventListener("change", (state) =>
      setForeground(state === "active"),
    );
    return () => listener.remove();
  }, []);
  const keepAwakeWhenOnline = useAppSettingsStore(
    (state) => state.keepAwakeWhenOnline,
  );

  // Keep screen awake while restaurant is OPEN (KDS mode) and setting is enabled
  useScreenAwake(
    isAuthenticated && foreground && isStoreOpen && keepAwakeWhenOnline,
    SCREEN_AWAKE_TAGS.RESTAURANT_KDS_OPEN,
  );

  if (!isAuthenticated) {
    return <Redirect href="/(public)/login" />;
  }

  return (
    <RestaurantSyncBoundary key={epoch}>
      <BottomNavProvider>
        <View style={{ flex: 1 }}>
          <StatusBar style="dark" />
          <RestaurantConnectivityBanner />
          <Stack
            screenOptions={{
              headerShown: false,
              animation: "none",
              contentStyle: { backgroundColor: "#F7F7F7" },
            }}
          >
            <Stack.Screen name="orders" />
            <Stack.Screen name="menu" />
            <Stack.Screen name="menu-dish" />
            <Stack.Screen name="menu-categories" />
            <Stack.Screen name="history" />
            <Stack.Screen name="reviews" />
            <Stack.Screen name="review-detail" />
            <Stack.Screen name="store" />
            <Stack.Screen name="store-edit" />
            <Stack.Screen name="reports" />
            <Stack.Screen name="wallet" />
            <Stack.Screen name="profile" />
            <Stack.Screen name="notifications" />
          </Stack>
        </View>
      </BottomNavProvider>
    </RestaurantSyncBoundary>
  );
}
