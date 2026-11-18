import "../global.css";
import React, { useState } from "react";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import {
  QueryProvider,
  configureAlertSound,
  registerAudioAppStateListener,
  createDefaultQueryClient,
} from "@repo/lib";
import {
  ThemeProvider,
  NotificationProvider,
  LoadingProvider,
  SwipeConfirmationProvider,
  GlassTarget,
  OfflineBanner,
  configureHaptics,
  KeyboardProvider,
  BottomSheetModalProvider,
} from "@repo/ui";
import { useAppSettingsStore } from "@repo/store";
import { useEatzyFonts } from "@repo/fonts";
import { RestaurantSessionBoundary } from "../src/features/auth";
import { restaurantConfig } from "../src/services/restaurant-api";
import { installRestaurantAudio } from "../src/features/sync/nativeAudio";
import { installRestaurantDeviceDiagnostics } from "../src/features/device/diagnostics";

// Connect user settings with UI haptics via Dependency Injection
configureHaptics({
  isEnabled: () => useAppSettingsStore.getState().hapticsEnabled,
});

// Connect user settings with AlertSound via Dependency Injection
configureAlertSound({
  isEnabled: () => useAppSettingsStore.getState().soundEnabled,
  getVolume: () => useAppSettingsStore.getState().soundVolume,
});
installRestaurantAudio();
installRestaurantDeviceDiagnostics();

// Register AppState listener to silence loops when app enters background
registerAudioAppStateListener();

import { GestureHandlerRootView } from "react-native-gesture-handler";

export default function RootLayout() {
  const { fontsLoaded, fontError } = useEatzyFonts();
  const [queryClient] = useState(() =>
    createDefaultQueryClient({ isMock: restaurantConfig.isMock }),
  );

  if (__DEV__) {
    console.log(
      "[RootLayout] Restaurant app loaded. Fonts ready:",
      fontsLoaded,
      "Font error:",
      fontError,
    );
  }

  if (!fontsLoaded && !fontError) {
    return null;
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <KeyboardProvider statusBarTranslucent navigationBarTranslucent>
          <QueryProvider client={queryClient} isMock={restaurantConfig.isMock}>
            <RestaurantSessionBoundary>
              <ThemeProvider defaultTheme="dark">
                <BottomSheetModalProvider>
                  <NotificationProvider>
                    <LoadingProvider>
                      <SwipeConfirmationProvider>
                        <StatusBar style="light" />
                        <OfflineBanner />
                        <GlassTarget>
                          <Stack
                            screenOptions={{
                              headerShown: false,
                              animation: "fade",
                            }}
                          >
                            <Stack.Screen name="index" />
                            <Stack.Screen name="(public)" />
                            <Stack.Screen name="(protected)" />
                          </Stack>
                        </GlassTarget>
                      </SwipeConfirmationProvider>
                    </LoadingProvider>
                  </NotificationProvider>
                </BottomSheetModalProvider>
              </ThemeProvider>
            </RestaurantSessionBoundary>
          </QueryProvider>
        </KeyboardProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
