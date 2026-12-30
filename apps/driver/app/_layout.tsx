import "../global.css";
// Android may start the app without a screen, only to deliver a location
import "@/features/online/background/driverLocationTask";
import React from "react";
import { Stack, router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";
import {
  OverlayCoverable,
  OverlayTransition,
  PullToRefreshHost,
  SplashScreen,
  SwipeConfirmSheet,
  Toaster,
  playNativeSound,
  configureLoader,
  tabTarget,
  tellTransition,
  NativeKeyboardRoom,
  buildAheadTouches,
} from "@repo/app-ui";
import { closeMessages, configureChat, useMessagesStore } from "@repo/app-ui/chat";
import { useEatzyFonts } from "@repo/fonts";
import { QueryProvider, configureAlertSound, registerAudioAppStateListener } from "@repo/lib";
import { useAppSettingsStore } from "@repo/store";
import {
  BottomSheetModalProvider,
  GlassTarget,
  KeyboardProvider,
  LoadingProvider,
  NotificationProvider,
  OfflineBanner,
  OverlayHost,
  SwipeConfirmationProvider,
  type SwipeConfirmationSheetProps,
  ThemeProvider,
  configureHaptics,
  configureKeyboardRoom,
  configureOverlayTransition,
  configurePatterns,
  configureUiSound,
  installWebText,
} from "@repo/ui";
import { openTab } from "@/features/navigation/openTab";
import { LOADER_LOOK } from "@/features/navigation/loaderLook";
import { FIRST_TAB } from "@/features/navigation/tabs";
import { configureApiRuntime } from "@/shared/runtime";

// Inter by default, no system font scaling, no clipped Vietnamese accents
installWebText();
// Sheets move in a view of their own, which nothing in JavaScript can hold up
configureOverlayTransition({ Transition: OverlayTransition, Coverable: OverlayCoverable, tell: tellTransition });
// Nor does the keyboard wait for it
configureKeyboardRoom(NativeKeyboardRoom);
configureApiRuntime();
configurePatterns({
  vertical: require("../assets/pattern/tall.jpg"),
  horizontal: require("../assets/pattern/wide.jpg"),
});
configureHaptics({ isEnabled: () => useAppSettingsStore.getState().hapticsEnabled });
configureUiSound((name) => {
  const { soundEnabled, soundVolume } = useAppSettingsStore.getState();
  if (soundEnabled) playNativeSound(name, soundVolume);
});
configureAlertSound({
  isEnabled: () => useAppSettingsStore.getState().soundEnabled,
  getVolume: () => useAppSettingsStore.getState().soundVolume,
});
// No ringing in the background
registerAudioAppStateListener();
configureChat({
  role: "DRIVER",
  // The order that a driver talks about is the one on the map
  openOrder: () => {
    if (useMessagesStore.getState().isOpen) closeMessages();
    // They are a page of their own when a link opened them
    else if (router.canGoBack()) router.back();
    openTab("home");
  },
});
configureLoader(LOADER_LOOK);
tabTarget.set(FIRST_TAB);

const ConfirmSheet = (props: SwipeConfirmationSheetProps) => <SwipeConfirmSheet {...props} />;

export default function RootLayout() {
  const { fontsLoaded, fontError } = useEatzyFonts();
  if (!fontsLoaded && !fontError) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1 }} {...buildAheadTouches}>
      <SafeAreaProvider>
        <KeyboardProvider statusBarTranslucent navigationBarTranslucent>
          <QueryProvider>
            <ThemeProvider defaultTheme="light">
              <BottomSheetModalProvider>
                <NotificationProvider renderToaster={false}>
                  <LoadingProvider>
                    <SwipeConfirmationProvider Sheet={ConfirmSheet} minProcessingMs={600}>
                      <StatusBar style="light" />
                      <OfflineBanner message="No internet connection" />
                      <GlassTarget>
                        <Stack screenOptions={{ headerShown: false, animation: "fade" }}>
                          <Stack.Screen name="index" />
                          <Stack.Screen name="(public)" />
                          <Stack.Screen name="(protected)" />
                        </Stack>
                      </GlassTarget>
                      <OverlayHost root />
                      <PullToRefreshHost />
                      <Toaster />
                      <SplashScreen tagline="Driver" color="#0B0C0E" glow="#84CC16" />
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
