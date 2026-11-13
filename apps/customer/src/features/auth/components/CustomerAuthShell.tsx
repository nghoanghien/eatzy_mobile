import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Keyboard, Platform, ScrollView, StyleSheet, TextInput, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from "react-native-reanimated";
import { AndroidSoftInputModes, KeyboardController, KeyboardStickyView } from "react-native-keyboard-controller";
import { usePathname } from "expo-router";
import { ImageWithFallback, isExpoGo, useLoading, Pressable } from "@repo/ui";
import { black, Scrim } from "@/components/ui/Scrim";
import { AuthDrawerContext } from "../context/AuthDrawerContext";

const StickyContainer = isExpoGo ? View : KeyboardStickyView;
/** Older versions report no keyboard at all in this mode */
const CAN_STOP_PANNING = Platform.OS === "android" && Number(Platform.Version) >= 30 && !isExpoGo;
/** Same spring as the web sheets */
const SHEET_SPRING = { damping: 30, stiffness: 150, mass: 1 } as const;
/** The sheet is off the screen by then, although the spring is still settling */
const EXIT_MS = 320;

export interface CustomerAuthShellProps {
  heroImageUri: string;
  children: React.ReactNode;
}

/** Full-screen photo with the login, register or recovery sheet sliding over it. */
export function CustomerAuthShell({ heroImageUri, children }: CustomerAuthShellProps) {
  const insets = useSafeAreaInsets();
  const { height: screenHeight } = useWindowDimensions();
  const pathname = usePathname();

  // Logging out leaves the loading screen on until this page is ready
  const { hide: hideLoading } = useLoading();
  useEffect(() => {
    const timer = setTimeout(hideLoading, 500);
    return () => clearTimeout(timer);
  }, [hideLoading]);

  const [isExiting, setIsExiting] = useState(false);
  const isExitingRef = useRef(false);
  const exitTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const sheetRef = useRef<View>(null);
  const scrollRef = useRef<ScrollView>(null);
  const contentRef = useRef<View>(null);
  const translateY = useSharedValue(screenHeight);

  const sheetStyle = useAnimatedStyle(() => ({ transform: [{ translateY: translateY.value }] }));

  // Every sheet rises from just below the screen
  useLayoutEffect(() => {
    if (exitTimer.current) clearTimeout(exitTimer.current);
    isExitingRef.current = false;
    setIsExiting(false);
    scrollRef.current?.scrollTo({ y: 0, animated: false });
    let sheetHeight = screenHeight;
    sheetRef.current?.measure((_x, _y, _w, height) => {
      if (height) sheetHeight = height;
    });
    translateY.value = sheetHeight;
    translateY.value = withSpring(0, SHEET_SPRING);
  }, [pathname, screenHeight, translateY]);

  useEffect(
    () => () => {
      if (exitTimer.current) clearTimeout(exitTimer.current);
    },
    [],
  );

  const animateExit = useCallback(
    (onComplete?: () => void) => {
      if (isExitingRef.current) return;
      isExitingRef.current = true;
      setIsExiting(true);
      Keyboard.dismiss();
      translateY.value = withSpring(screenHeight, SHEET_SPRING);
      exitTimer.current = setTimeout(() => onComplete?.(), EXIT_MS);
    },
    [screenHeight, translateY],
  );

  const contextValue = useMemo(() => ({ animateExit, isExiting }), [animateExit, isExiting]);

  // Android ignores that the sheet already moved up, and would push the whole window up as well
  useEffect(() => {
    if (!CAN_STOP_PANNING) return;
    KeyboardController.setInputMode(AndroidSoftInputModes.SOFT_INPUT_ADJUST_NOTHING);
    return () => KeyboardController.setDefaultMode();
  }, []);

  const [keyboardHeight, setKeyboardHeight] = useState(0);
  useEffect(() => {
    const show = Keyboard.addListener("keyboardDidShow", (e) => setKeyboardHeight(e.endCoordinates.height));
    const hide = Keyboard.addListener("keyboardDidHide", () => setKeyboardHeight(0));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  // The sheet gets shorter above the keyboard: bring the field in use back into view
  useEffect(() => {
    if (!keyboardHeight) return;
    const frame = requestAnimationFrame(() => {
      const content = contentRef.current;
      if (!content) return;
      TextInput.State.currentlyFocusedInput()?.measureLayout(content, (_x, y) =>
        scrollRef.current?.scrollTo({ y: Math.max(0, y - 120), animated: true }),
      );
    });
    return () => cancelAnimationFrame(frame);
  }, [keyboardHeight]);

  const maxHeight = keyboardHeight
    ? screenHeight - keyboardHeight - insets.top - 16
    : screenHeight * (pathname.includes("login") ? 0.85 : 0.9);

  return (
    <AuthDrawerContext.Provider value={contextValue}>
      <View className="flex-1 bg-black justify-end">
        <View style={StyleSheet.absoluteFill} pointerEvents="none">
          <ImageWithFallback
            source={heroImageUri}
            placeholderMode="horizontal"
            containerClassName="w-full h-full"
            transition={800}
            priority="high"
            style={styles.hero}
          />
          <Scrim to="b" from={black(0.2)} via={black(0)} end={black(0.6)} />
        </View>

        <Pressable focusable={false} accessible={false} onPress={Keyboard.dismiss} className="flex-1" />

        <StickyContainer enabled={!isExiting}>
          <Animated.View
            ref={sheetRef}
            pointerEvents={isExiting ? "none" : "auto"}
            style={[styles.sheet, { maxHeight }, sheetStyle]}
          >
            <ScrollView
              ref={scrollRef}
              bounces={false}
              overScrollMode="never"
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              style={styles.scroll}
              contentContainerStyle={{
                paddingHorizontal: 24,
                paddingTop: 40,
                paddingBottom: keyboardHeight ? 24 : 40 + insets.bottom,
              }}
            >
              <View ref={contentRef} collapsable={false}>
                {children}
              </View>
            </ScrollView>
          </Animated.View>
        </StickyContainer>
      </View>
    </AuthDrawerContext.Provider>
  );
}

const styles = StyleSheet.create({
  hero: { transform: [{ scale: 1.1 }] },
  sheet: {
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: 48,
    borderTopRightRadius: 48,
    boxShadow: "0 -20px 60px rgba(0,0,0,0.15)",
  },
  scroll: { flexGrow: 0, borderTopLeftRadius: 48, borderTopRightRadius: 48, overflow: "hidden" },
});
