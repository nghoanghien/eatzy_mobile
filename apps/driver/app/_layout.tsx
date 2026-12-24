import "../global.css";
// CRITICAL: Register TaskManager background tasks at entry point for headless execution
import "../src/features/online/background/driverLocationTask";
import React from "react";
import { setRefreshTokenHandler } from "@repo/api";
import { secureStorage, useAppSettingsStore } from "@repo/store";
import { configureHaptics } from "@repo/ui";

// Connect SecureStore with HTTP client for background token refresh
setRefreshTokenHandler({
  get: () => secureStorage.getRefreshToken(),
  set: (token) => secureStorage.setRefreshToken(token),
  clear: () => secureStorage.clearRefreshToken(),
});

// Connect user settings with UI haptics via Dependency Injection
configureHaptics({
  isEnabled: () => useAppSettingsStore.getState().hapticsEnabled,
});

import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import {
  QueryProvider,
  configureAlertSound,
  registerAudioAppStateListener,
} from "@repo/lib";

// Connect user settings with AlertSound via Dependency Injection
configureAlertSound({
  isEnabled: () => useAppSettingsStore.getState().soundEnabled,
  getVolume: () => useAppSettingsStore.getState().soundVolume,
});

// Register AppState listener to silence loops when app enters background
registerAudioAppStateListener();
import {
  ThemeProvider,
  NotificationProvider,
  LoadingProvider,
  SwipeConfirmationProvider,
  GlassTarget,
  OfflineBanner,
  KeyboardProvider,
  BottomSheetModalProvider,
} from "@repo/ui";
import { useEatzyFonts } from "@repo/fonts";

import { GestureHandlerRootView } from "react-native-gesture-handler";
import { Toaster } from "@/components/toast";

export default function RootLayout() {
  const { fontsLoaded, fontError } = useEatzyFonts();

  if (__DEV__) {
    console.log("[RootLayout] Driver app loaded. Fonts ready:", fontsLoaded, "Font error:", fontError);
  }

  if (!fontsLoaded && !fontError) {
    return null;
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <KeyboardProvider statusBarTranslucent navigationBarTranslucent>
          <QueryProvider>
            <ThemeProvider defaultTheme="dark">
              <BottomSheetModalProvider>
                <NotificationProvider>
                  <LoadingProvider>
                    <SwipeConfirmationProvider>
                      <StatusBar style="light" />
                      <OfflineBanner />
                      <GlassTarget>
                        <Stack screenOptions={{ headerShown: false, animation: "fade" }}>
                          <Stack.Screen name="index" />
                          <Stack.Screen name="(public)" />
                          <Stack.Screen name="(protected)" />
                        </Stack>
                      </GlassTarget>
                      <Toaster />
                    </SwipeConfirmationProvider>
                  </LoadingProvider>
                </NotificationProvider>
              </BottomSheetModalProvider>
            </ThemeProvider>
          </QueryProvider>
        </KeyboardProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
