import "../global.css";
import React from "react";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { QueryProvider, configureAlertSound, registerAudioAppStateListener } from "@repo/lib";
import {
  ThemeProvider,
  NotificationProvider,
  LoadingProvider,
  SwipeConfirmationProvider,
  GlassTarget,
  OfflineBanner,
  configureHaptics,
  configureUiSound,
  configureKeyboardRoom,
  configureOverlayTransition,
  KeyboardProvider,
  BottomSheetModalProvider,
  OverlayHost,
  installWebText,
} from "@repo/ui";
import { useAppSettingsStore } from "@repo/store";
import { useEatzyFonts } from "@repo/fonts";
import { configureChat } from "@repo/app-ui/chat";
import { configureApiRuntime } from "@/shared/config/runtime";
import { pendingOpenOrder } from "@/features/orders/components/CurrentOrdersDrawer";
import { useUIStore } from "@/store/uiStore";
import {
  Toaster,
  SplashScreen,
  PullToRefreshHost,
  SwipeConfirmSheet,
  OverlayCoverable,
  OverlayTransition,
  tellTransition,
  playNativeSound,
  NativeKeyboardRoom,
} from "@repo/app-ui";
import { FlyToCartLayer } from "@/components/fly/flyToCart";

// Inter by default, no system font scaling, no clipped Vietnamese accents (same text as the web app)
installWebText();

// Sheets and drawers move in a view of their own, which nothing in JavaScript can hold up
configureOverlayTransition({ Transition: OverlayTransition, Coverable: OverlayCoverable, tell: tellTransition });
// Nor does the keyboard wait for it
configureKeyboardRoom(NativeKeyboardRoom);

// Mock vs real backend + app role for the shared mock adapter
configureApiRuntime();
configureChat({
  role: "CUSTOMER",
  openOrder: (orderId) => {
    pendingOpenOrder.id = orderId;
    useUIStore.getState().setOrdersDrawerOpen(true);
  },
});

// Connect user settings with UI haptics via Dependency Injection
configureHaptics({
  isEnabled: () => useAppSettingsStore.getState().hapticsEnabled,
});

// The small sounds that answer a tap
configureUiSound((name) => {
  const { soundEnabled, soundVolume } = useAppSettingsStore.getState();
  if (soundEnabled) playNativeSound(name, soundVolume);
});

// Connect user settings with AlertSound via Dependency Injection
configureAlertSound({
  isEnabled: () => useAppSettingsStore.getState().soundEnabled,
  getVolume: () => useAppSettingsStore.getState().soundVolume,
});

// Register AppState listener to silence loops when app enters background
registerAudioAppStateListener();

import { GestureHandlerRootView } from "react-native-gesture-handler";

export default function RootLayout() {
  const { fontsLoaded, fontError } = useEatzyFonts();

  if (__DEV__) {
    console.log("[RootLayout] Customer app loaded. Fonts ready:", fontsLoaded, "Font error:", fontError);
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
                <NotificationProvider renderToaster={false}>
                  <LoadingProvider>
                    <SwipeConfirmationProvider Sheet={SwipeConfirmSheet} minProcessingMs={2000}>
                      <StatusBar style="light" />
                      <OfflineBanner />
                      <GlassTarget>
                        <Stack screenOptions={{ headerShown: false, animation: "fade" }}>
                          <Stack.Screen name="index" />
                          <Stack.Screen name="(public)" />
                          <Stack.Screen name="(protected)" />
                        </Stack>
                      </GlassTarget>
                      <OverlayHost root />
                      <PullToRefreshHost />
                      <FlyToCartLayer />
                      <Toaster />
                      <SplashScreen />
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
