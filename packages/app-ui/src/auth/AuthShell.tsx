import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Keyboard, Platform, ScrollView, StyleSheet, TextInput, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated, { Easing, useAnimatedStyle, useSharedValue, withSpring, withTiming } from "react-native-reanimated";
import { router, usePathname, type Href } from "expo-router";
import {
  AndroidSoftInputModes,
  ImageWithFallback,
  KeyboardController,
  KeyboardStickyView,
  MotiView,
  Pressable,
  isExpoGo,
  useLoading,
} from "@repo/ui";
import { black, Scrim } from "../ui/Scrim";
import { useIsTablet } from "../ui/wide";

const StickyContainer = isExpoGo ? View : KeyboardStickyView;
/** Older versions report no keyboard at all in this mode */
const CAN_STOP_PANNING = Platform.OS === "android" && Number(Platform.Version) >= 30 && !isExpoGo;
/** Same spring as the web sheets */
const SHEET_SPRING = { damping: 30, stiffness: 150, mass: 1 } as const;
/** A sheet goes down faster than it comes up. */
const EXIT_MS = 240;
/** It takes the next page about as long to be drawn as the sheet needs for the rest of its way. */
const NEXT_PAGE_AFTER_MS = 130;
/** A guess, until the keyboard has been open once. */
const USUAL_KEYBOARD = 330;
/** From one step of a sheet to a higher or lower one. */
const STEP_CHANGE = { duration: 260, easing: Easing.out(Easing.cubic) } as const;
const KEYBOARD_GONE_MS = 120;
const FULL_PAGE_RISE = { duration: 360, easing: Easing.out(Easing.cubic) } as const;
/** Enough for the way up to have begun. */
const CONTENT_AFTER_MS = 50;
/** White below the sheet, for while it is higher than it will be. */
const SKIRT = 700;

interface AuthSheet {
  /** The sheet goes down, and then `onComplete` is called. */
  animateExit: (onComplete?: () => void) => void;
  /** To another page in front of the sign in, whose sheet comes up once this one is down. */
  goTo: (page: Href) => void;
  /** Another step has just been put on the sheet: its upper edge glides from the old height to the new one. */
  glide: () => void;
}

const AuthSheetContext = createContext<AuthSheet>({
  animateExit: (onComplete) => onComplete?.(),
  goTo: (page) => router.replace(page),
  glide: () => {},
});
export const useAuthSheet = () => useContext(AuthSheetContext);

/** For what a step of a sheet consists of. */
export function useStepChange() {
  const { glide } = useAuthSheet();
  useLayoutEffect(glide, [glide]);
}

const PAGES = /^\/(login|register|forgot-password|application|pending-review)\b/;

/** The page in front of the sign in. While the app fades over to one behind it, this is still the last one. */
export function useAuthPage() {
  const pathname = usePathname();
  const last = useRef("/login");
  if (PAGES.test(pathname)) last.current = pathname;
  return last.current;
}

function Backdrop({ hero }: { hero?: string }) {
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <ImageWithFallback
        source={hero}
        placeholderMode={hero ? "horizontal" : "vertical"}
        containerClassName="w-full h-full"
        transition={800}
        priority="high"
        style={styles.hero}
      />
      <Scrim to="b" from={black(0.2)} via={black(0)} end={black(hero ? 0.6 : 0.5)} />
    </View>
  );
}

/**
 * For pages as large as the screen: they come up over the same pattern as the sheets. What is on them belongs in a
 * `FullPageContent`, or the way up would have to wait for it.
 */
export function AuthFullPage({ children }: { children: ReactNode }) {
  const { height } = useWindowDimensions();
  const translateY = useSharedValue(height);
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: translateY.value }] }));
  useEffect(() => {
    translateY.value = withTiming(0, FULL_PAGE_RISE);
  }, [translateY]);
  return (
    <View className="flex-1 bg-black">
      <Backdrop />
      <Animated.View style={[styles.fullPage, style]}>{children}</Animated.View>
    </View>
  );
}

/** Drawn while the page is on its way up, and faded in. */
export function FullPageContent({ children }: { children: ReactNode }) {
  const [isDrawn, setIsDrawn] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setIsDrawn(true), CONTENT_AFTER_MS);
    return () => clearTimeout(timer);
  }, []);
  if (!isDrawn) return null;
  return (
    <MotiView
      from={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ type: "timing", duration: 220 }}
      style={styles.content}
    >
      {children}
    </MotiView>
  );
}

interface AuthShellProps {
  /** A photo over the pattern of the app. */
  hero?: string;
  /** Between the sides of the sheet and what is on it. */
  padding?: number;
  children: ReactNode;
}

/** The pattern or a photo, and over it the sheet of the login, the sign up or a forgotten password. */
export function AuthShell({ hero, padding = 32, children }: AuthShellProps) {
  const insets = useSafeAreaInsets();
  const { height: screenHeight } = useWindowDimensions();
  // On a tablet the sheet is a window in the middle of the photo
  const isTablet = useIsTablet();
  const [sheetHeight, setSheetHeight] = useState(0);
  const page = useAuthPage();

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
  const lastKeyboard = useRef(USUAL_KEYBOARD);
  const translateY = useSharedValue(screenHeight);

  const sheetStyle = useAnimatedStyle(() => ({ transform: [{ translateY: translateY.value }] }));

  // With no layout animation of Reanimated: turning one off while it is about to start takes the app down
  const height = useRef(0);
  const glide = useCallback(() => {
    const before = height.current;
    sheetRef.current?.measure((_x, _y, _w, after) => {
      height.current = after;
      if (!before || !after || before === after || isTablet || isExitingRef.current) return;
      translateY.value = after - before;
      translateY.value = withTiming(0, STEP_CHANGE);
    });
  }, [isTablet, translateY]);

  const [keyboardHeight, setKeyboardHeight] = useState(0);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const show = Keyboard.addListener("keyboardDidShow", (e) => {
      clearTimeout(timer);
      lastKeyboard.current = e.endCoordinates.height;
      setKeyboardHeight(e.endCoordinates.height);
    });
    const hide = Keyboard.addListener("keyboardDidHide", () => {
      clearTimeout(timer);
      // Told a moment too early: a sheet that is higher already would be lifted over the edge of the screen
      timer = setTimeout(() => setKeyboardHeight(0), KEYBOARD_GONE_MS);
    });
    return () => {
      clearTimeout(timer);
      show.remove();
      hide.remove();
    };
  }, []);
  useLayoutEffect(() => {
    if (!keyboardHeight) glide();
  }, [keyboardHeight, glide]);

  // Every sheet rises from just below the screen
  useLayoutEffect(() => {
    if (exitTimer.current) clearTimeout(exitTimer.current);
    isExitingRef.current = false;
    setIsExiting(false);
    scrollRef.current?.scrollTo({ y: 0, animated: false });
    let distance = screenHeight;
    sheetRef.current?.measure((_x, _y, _w, height) => {
      if (height && !isTablet) distance = height;
    });
    translateY.value = distance;
    translateY.value = withSpring(0, SHEET_SPRING);
  }, [isTablet, page, screenHeight, translateY]);

  useEffect(
    () => () => {
      if (exitTimer.current) clearTimeout(exitTimer.current);
    },
    [],
  );

  const leave = useCallback(
    (onComplete: (() => void) | undefined, after: number) => {
      if (isExitingRef.current) return;
      isExitingRef.current = true;
      // No further than out of sight, or there is nothing to see for a while
      let distance = screenHeight;
      sheetRef.current?.measure((_x, _y, _w, height) => {
        if (height && !isTablet) distance = height + (Keyboard.isVisible() ? lastKeyboard.current : 0);
      });
      setIsExiting(true);
      Keyboard.dismiss();
      translateY.value = withTiming(distance, { duration: EXIT_MS, easing: Easing.in(Easing.quad) });
      exitTimer.current = setTimeout(() => onComplete?.(), after);
    },
    [isTablet, screenHeight, translateY],
  );

  const sheet = useMemo<AuthSheet>(
    () => ({
      animateExit: (onComplete) => leave(onComplete, EXIT_MS),
      goTo: (next) => leave(() => router.replace(next), NEXT_PAGE_AFTER_MS),
      glide,
    }),
    [glide, leave],
  );

  // Android ignores that the sheet already moved up, and would push the whole window up as well
  useEffect(() => {
    if (!CAN_STOP_PANNING) return;
    KeyboardController.setInputMode(AndroidSoftInputModes.SOFT_INPUT_ADJUST_NOTHING);
    return () => KeyboardController.setDefaultMode();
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
    : screenHeight * (page.includes("login") ? 0.85 : 0.9);

  // The window has free space below it, and only has to go up by what is missing there
  const spaceBelow = isTablet ? Math.max(0, (screenHeight - sheetHeight) / 2 - 16) : 0;

  return (
    <AuthSheetContext.Provider value={sheet}>
      <View className="flex-1 bg-black justify-end">
        <Backdrop hero={hero} />

        <Pressable focusable={false} accessible={false} onPress={Keyboard.dismiss} className="flex-1" />

        <StickyContainer enabled={!isExiting} offset={{ opened: Math.min(lastKeyboard.current, spaceBelow) }}>
          <Animated.View
            ref={sheetRef}
            pointerEvents={isExiting ? "none" : "auto"}
            onLayout={(e) => {
              height.current = e.nativeEvent.layout.height;
              setSheetHeight(height.current);
            }}
            style={[styles.sheet, isTablet && styles.window, { maxHeight }, sheetStyle]}
          >
            {isTablet ? null : <View pointerEvents="none" style={styles.skirt} />}
            <ScrollView
              ref={scrollRef}
              bounces={false}
              overScrollMode="never"
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              style={[styles.scroll, isTablet && styles.rounded]}
              contentContainerStyle={{
                paddingHorizontal: padding,
                paddingTop: 40,
                paddingBottom: keyboardHeight ? 24 : 40 + (isTablet ? 0 : insets.bottom),
              }}
            >
              <View ref={contentRef} collapsable={false}>
                {children}
              </View>
            </ScrollView>
          </Animated.View>
        </StickyContainer>
        {isTablet ? <View pointerEvents="none" className="flex-1" /> : null}
      </View>
    </AuthSheetContext.Provider>
  );
}

const styles = StyleSheet.create({
  window: { width: 480, alignSelf: "center", borderRadius: 48 },
  rounded: { borderRadius: 48 },
  hero: { transform: [{ scale: 1.1 }] },
  sheet: {
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: 48,
    borderTopRightRadius: 48,
    boxShadow: "0 -20px 60px rgba(0,0,0,0.15)",
  },
  fullPage: {
    flex: 1,
    overflow: "hidden",
    backgroundColor: "#F7F7F7",
    boxShadow: "0 -20px 60px rgba(0,0,0,0.15)",
  },
  content: { flex: 1 },
  skirt: { position: "absolute", top: "100%", left: 0, right: 0, height: SKIRT, backgroundColor: "#FFFFFF" },
  scroll: { flexGrow: 0, borderTopLeftRadius: 48, borderTopRightRadius: 48, overflow: "hidden" },
});
