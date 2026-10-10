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

export interface CustomerAuthShellProps {
  heroImageUri?: string;
  heroImageSource?: any;
  children: React.ReactNode;
}

export const CustomerAuthShell: React.FC<CustomerAuthShellProps> = ({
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

    // Silky smooth physical spring entrance
    translateY.value = withSpring(0, {
      damping: 28,
      stiffness: 140,
      mass: 0.8,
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

  // Track keyboard height once on completion events (not per animation frame)
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  useEffect(() => {
    const showSub = Keyboard.addListener("keyboardDidShow", (e) => {
      setKeyboardHeight(e.endCoordinates.height);
    });
    const hideSub = Keyboard.addListener("keyboardDidHide", () => {
      setKeyboardHeight(0);
    });
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  // Clamped once when keyboard finishes opening: prevents drawer top from ever overflowing past screen
  const resolvedMaxHeight = useMemo(() => {
    if (keyboardHeight > 0) {
      return screenHeight - keyboardHeight - insets.top - 16;
    }
    return screenHeight * 0.88;
  }, [screenHeight, keyboardHeight, insets.top]);

  return (
    <AuthDrawerContext.Provider value={contextValue}>
      <View className="flex-1 bg-black justify-end">
        {/* 1. Immersive Full-Screen Hero Image */}
        <View className="absolute inset-0 w-full h-full" pointerEvents="none">
          <ImageWithFallback
            source={
              heroImageSource ??
              (heroImageUri ? { uri: heroImageUri } : placeholderImages.vertical)
            }
            containerClassName="w-full h-full absolute inset-0"
            className="w-full h-full"
            contentFit="cover"
            priority="high"
            cachePolicy="memory-disk"
          />
          <View className="absolute inset-0 bg-black/25" />
        </View>

        {/* 2. Top Area Spacer: tapping dismisses keyboard (outside sticky view, 0 layout overhead) */}
        <Pressable
          focusable={false}
          onPress={Keyboard.dismiss}
          className="flex-1"
        />

        {/* 3. Outer View: KeyboardStickyView moves drawer with keyboard purely via GPU Transform on UI thread */}
        <StickyContainer enabled={!isExiting}>
          {/* 4. Middle View: Animated.View handles route entrance (withSpring) and exit (withTiming) */}
          <Animated.View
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

export default CustomerAuthShell;
