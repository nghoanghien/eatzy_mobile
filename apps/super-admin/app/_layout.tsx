import "../global.css";
import React from "react";
import { Stack } from "expo-router";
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
import { useEatzyFonts } from "@repo/fonts";
import { QueryProvider } from "@repo/lib";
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
  configureUiSound,
  installWebText,
} from "@repo/ui";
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
configureHaptics({ isEnabled: () => useAppSettingsStore.getState().hapticsEnabled });
configureUiSound((name) => {
  const { soundEnabled, soundVolume } = useAppSettingsStore.getState();
  if (soundEnabled) playNativeSound(name, soundVolume);
});
configureLoader(LOADER_LOOK);
tabTarget.set(FIRST_TAB);

const ConfirmSheet = (props: SwipeConfirmationSheetProps) => <SwipeConfirmSheet {...props} language="en" isBlurred />;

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
                      <SplashScreen tagline="Super Admin" color="#0B0C0E" glow="#84CC16" />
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
