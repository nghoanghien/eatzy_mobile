import "../global.css";
import React, { useState } from "react";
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
  sileo,
  configureLoader,
  tabTarget,
  tellTransition,
  NativeKeyboardRoom,
  buildAheadTouches,
} from "@repo/app-ui";
import { useEatzyFonts } from "@repo/fonts";
import {
  QueryProvider,
  configureAlertSound,
  createDefaultQueryClient,
  registerAudioAppStateListener,
  setGlobalErrorNotifier,
} from "@repo/lib";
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
import { RestaurantSessionBoundary } from "@/features/auth";
import { installRestaurantDeviceDiagnostics } from "@/features/device/diagnostics";
import { LOADER_LOOK } from "@/features/navigation/loaderLook";
import { FIRST_TAB } from "@/features/navigation/tabs";
import { installRestaurantAudio } from "@/features/sync/nativeAudio";
import { restaurantConfig } from "@/services/restaurant-api";

// Inter by default, no system font scaling, no clipped Vietnamese accents
installWebText();
// Sheets move in a view of their own, which nothing in JavaScript can hold up
configureOverlayTransition({ Transition: OverlayTransition, Coverable: OverlayCoverable, tell: tellTransition });
// Nor does the keyboard wait for it
configureKeyboardRoom(NativeKeyboardRoom);
setGlobalErrorNotifier((message) => sileo.error({ title: "That did not work", description: message }));
configureHaptics({ isEnabled: () => useAppSettingsStore.getState().hapticsEnabled });
configureUiSound((name) => {
  const { soundEnabled, soundVolume } = useAppSettingsStore.getState();
  if (soundEnabled) playNativeSound(name, soundVolume);
});
// The chime of a new order, which goes on until somebody looks
configureAlertSound({
  isEnabled: () => useAppSettingsStore.getState().soundEnabled,
  getVolume: () => useAppSettingsStore.getState().soundVolume,
});
configurePatterns({
  vertical: require("../assets/pattern/tall.jpg"),
  horizontal: require("../assets/pattern/wide.jpg"),
});
installRestaurantAudio();
installRestaurantDeviceDiagnostics();
registerAudioAppStateListener();
configureLoader(LOADER_LOOK);
tabTarget.set(FIRST_TAB);

const ConfirmSheet = (props: SwipeConfirmationSheetProps) => <SwipeConfirmSheet {...props} />;

export default function RootLayout() {
  const { fontsLoaded, fontError } = useEatzyFonts();
  const [queryClient] = useState(() => createDefaultQueryClient({ isMock: restaurantConfig.isMock }));
  if (!fontsLoaded && !fontError) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1 }} {...buildAheadTouches}>
      <SafeAreaProvider>
        <KeyboardProvider statusBarTranslucent navigationBarTranslucent>
          <QueryProvider client={queryClient} isMock={restaurantConfig.isMock}>
            <RestaurantSessionBoundary>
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
                        <SplashScreen tagline="For Restaurants" />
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
