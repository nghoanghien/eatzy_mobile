import React, { useState, useRef, useCallback, useEffect, useMemo } from "react";
import {
  View,
  Pressable,
  Keyboard,
  useWindowDimensions,
  ScrollView,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  Easing,
  runOnJS,
} from "react-native-reanimated";
import { usePathname } from "expo-router";
import { ImageWithFallback, isExpoGo, placeholderImages } from "@repo/ui";
import { KeyboardStickyView } from "react-native-keyboard-controller";
import { AuthDrawerContext } from "../context/AuthDrawerContext";

const StickyContainer = isExpoGo ? View : KeyboardStickyView;

export interface RestaurantAuthShellProps {
  heroImageUri?: string;
  heroImageSource?: any;
  children: React.ReactNode;
}

export const RestaurantAuthShell: React.FC<RestaurantAuthShellProps> = ({
  heroImageUri,
  heroImageSource,
  children,
}) => {
  const insets = useSafeAreaInsets();
  const { height: screenHeight } = useWindowDimensions();
  const drawerHeight = screenHeight || 900;
  const pathname = usePathname();

  const [isExiting, setIsExiting] = useState(false);
  const isExitingRef = useRef(false);
  const exitTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Initial position: Off-screen below the bottom
  const translateY = useSharedValue(drawerHeight);

  // Drawer entrance/exit slide animation (GPU transform on middle view)
  const drawerAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
  }));

  // Trigger organic physical spring animation whenever screen gains focus
  useEffect(() => {
    if (exitTimeoutRef.current) {
      clearTimeout(exitTimeoutRef.current);
      exitTimeoutRef.current = null;
    }
    isExitingRef.current = false;
    setIsExiting(false);

    // Silky smooth physical spring entrance that settles promptly
    translateY.value = withSpring(0, {
      damping: 30,
      stiffness: 160,
      mass: 0.7,
      overshootClamping: true,
    });

    return () => {
      if (exitTimeoutRef.current) {
        clearTimeout(exitTimeoutRef.current);
        exitTimeoutRef.current = null;
      }
      isExitingRef.current = false;
      setIsExiting(false);
    };
  }, [pathname, translateY]);

  // Trigger exit slide-down animation and execute callback on complete
  const animateExit = useCallback(
    (onComplete?: () => void) => {
      if (isExitingRef.current) {
        return;
      }
      isExitingRef.current = true;
      setIsExiting(true);
      Keyboard.dismiss();

      let callbackExecuted = false;
      const safeCallback = () => {
        if (callbackExecuted) return;
        callbackExecuted = true;
        if (exitTimeoutRef.current) {
          clearTimeout(exitTimeoutRef.current);
          exitTimeoutRef.current = null;
        }
        isExitingRef.current = false;
        setIsExiting(false);
        onComplete?.();
      };

      // Fallback timeout
      exitTimeoutRef.current = setTimeout(safeCallback, 250);

      // Snappy slide-down: 200ms with smooth cubic-bezier easing
      translateY.value = withTiming(
        drawerHeight,
        {
          duration: 200,
          easing: Easing.bezier(0.25, 0.1, 0.25, 1),
        },
        () => {
          "worklet";
          runOnJS(safeCallback)();
        }
      );
    },
    [drawerHeight, translateY]
  );

  // Memoize context value to avoid re-renders of the form tree
  const contextValue = useMemo(
    () => ({ animateExit, isExiting }),
    [animateExit, isExiting]
  );

  // Fixed max height to prevent abrupt layout resizing/jolting when keyboard shows or hides
  const resolvedMaxHeight = useMemo(() => {
    return screenHeight * 0.88;
  }, [screenHeight]);

  // Track drawer content height to dynamically adapt the keyboard lift for each drawer
  const [drawerContentHeight, setDrawerContentHeight] = useState(0);

  // Dynamic offset calculation based on drawer content height:
  // - Short drawers (e.g. Forgot Password ~280px): opened offset is 0 -> lifts fully with keyboard, NEVER covered.
  // - Tall drawers (e.g. Login ~510px): offsets the overflow so the drawer top never pushes into the status bar/notch.
  const stickyOffset = useMemo(() => {
    // Top boundary ceiling: leaves comfortable breathing room below status bar for hero image
    const maxAllowedTop = Math.max(insets.top + 70, 130);
    const projectedTop = screenHeight - drawerContentHeight - 300;

    const openedOffset =
      drawerContentHeight > 0 && projectedTop < maxAllowedTop
        ? Math.round(maxAllowedTop - projectedTop)
        : 0;

    return {
      closed: 0,
      opened: openedOffset,
    };
  }, [screenHeight, drawerContentHeight, insets.top]);

  return (
    <AuthDrawerContext.Provider value={contextValue}>
      <View className="flex-1 bg-black justify-end">
        {/* 1. Immersive Full-Screen Hero Image */}
        <View className="absolute inset-0 w-full h-full" pointerEvents="none">
          <ImageWithFallback
            source={
              heroImageUri
                ? { uri: heroImageUri }
                : (heroImageSource ?? placeholderImages.vertical)
            }
            containerClassName="w-full h-full absolute inset-0"
            className="w-full h-full"
            contentFit="cover"
            priority="high"
            cachePolicy="memory-disk"
          />
          {/* Subtle dark overlay for sketched doodle contrast matching original hero */}
          <View className="absolute inset-0 bg-black/30" />
        </View>

        {/* 2. Top Area Spacer: tapping dismisses keyboard */}
        <Pressable
          focusable={false}
          onPress={Keyboard.dismiss}
          className="flex-1"
        />

        {/* 3. Outer View: KeyboardStickyView moves drawer with keyboard purely via GPU Transform on UI thread */}
        <StickyContainer enabled={!isExiting} offset={stickyOffset}>
          {/* 4. Middle View: Animated.View handles route entrance (withSpring) and exit (withTiming) */}
          <Animated.View
            onLayout={(e) => {
              const h = e.nativeEvent.layout.height;
              if (h > 0 && Math.abs(h - drawerContentHeight) > 10) {
                setDrawerContentHeight(h);
              }
            }}
            pointerEvents={isExiting ? "none" : "auto"}
            style={[
              drawerAnimatedStyle,
              {
                paddingBottom: Math.max(insets.bottom, 16),
                maxHeight: resolvedMaxHeight,
              },
            ]}
            className="w-full bg-white rounded-t-[48px] px-7 pt-7 shadow-2xl overflow-hidden"
          >
            <ScrollView
              bounces={false}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={{ flexGrow: 1 }}
            >
              {children}
            </ScrollView>
          </Animated.View>
        </StickyContainer>
      </View>
    </AuthDrawerContext.Provider>
  );
};

export default RestaurantAuthShell;
