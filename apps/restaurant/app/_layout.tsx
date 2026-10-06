import "../global.css";
import React from "react";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import {
  QueryProvider,
  configureAlertSound,
  registerAudioAppStateListener,
} from "@repo/lib";
import {
  ThemeProvider,
  NotificationProvider,
  LoadingProvider,
  SwipeConfirmationProvider,
  GlassTarget,
  OfflineBanner,
  configureHaptics,
} from "@repo/ui";
import { useAppSettingsStore } from "@repo/store";
import { useEatzyFonts } from "@repo/fonts";

// Connect user settings with UI haptics via Dependency Injection
configureHaptics({
  isEnabled: () => useAppSettingsStore.getState().hapticsEnabled,
});

// Connect user settings with AlertSound via Dependency Injection
configureAlertSound({
  isEnabled: () => useAppSettingsStore.getState().soundEnabled,
  getVolume: () => useAppSettingsStore.getState().soundVolume,
});

// Register AppState listener to silence loops when app enters background
registerAudioAppStateListener();

import { KeyboardProvider } from "react-native-keyboard-controller";

export default function RootLayout() {
  const { fontsLoaded, fontError } = useEatzyFonts();

  if (!fontsLoaded && !fontError) {
    return null;
  }

  return (
    <SafeAreaProvider>
      <KeyboardProvider statusBarTranslucent navigationBarTranslucent>
        <QueryProvider>
          <ThemeProvider defaultTheme="dark">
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
                </SwipeConfirmationProvider>
              </LoadingProvider>
            </NotificationProvider>
          </ThemeProvider>
        </QueryProvider>
      </KeyboardProvider>
    </SafeAreaProvider>
  );
}
