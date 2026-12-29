import React, { useEffect, useState } from "react";
import { View, Text } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated, {
  SlideInUp,
  SlideOutUp,
  SlideInDown,
  SlideOutDown,
} from "react-native-reanimated";
import { useIsOnline } from "@repo/hooks";
import { WifiOff } from "../icons";
import { cn } from "../tailwind";

export interface OfflineBannerProps {
  /**
   * Main text message displayed in the banner.
   * @default "No internet connection"
   */
  message?: string;
  /**
   * Secondary subtitle / status hint.
   * @default "Các thao tác sẽ tự động đồng bộ khi có mạng"
   */
  subMessage?: string;
  /**
   * Manual override for testing or preview purposes.
   * When undefined, defaults to useIsOnline() hook.
   */
  isOnlineOverride?: boolean;
  /**
   * Vertical positioning of the banner.
   * @default "top"
   */
  position?: "top" | "bottom";
  /**
   * Additional NativeWind / Tailwind className for custom styling.
   */
  className?: string;
}

/** NetInfo reports "offline" for a moment while the app starts or the phone changes network. */
const OFFLINE_DELAY_MS = 1500;

function useOfflineFor(delay: number): boolean {
  const isOnline = useIsOnline();
  const [isOffline, setIsOffline] = useState(false);
  useEffect(() => {
    if (isOnline) {
      setIsOffline(false);
      return;
    }
    const timer = setTimeout(() => setIsOffline(true), delay);
    return () => clearTimeout(timer);
  }, [isOnline, delay]);
  return isOffline;
}

/**
 * OfflineBanner component for Eatzy Mobile.
 *
 * Automatically displays when network connectivity is lost and hides when restored.
 * - Smooth entering/exiting layout animations via React Native Reanimated.
 * - Non-blocking: Uses `pointerEvents="box-none"` and `pointerEvents="none"` so user
 *   interaction on underlying screens is never obstructed.
 * - Safe area aware: Automatically calculates top/bottom insets to avoid overlapping
 *   the Dynamic Island, notch, status bar, or tab bar.
 */
export const OfflineBanner: React.FC<OfflineBannerProps> = ({
  message = "No internet connection",
  subMessage,
  isOnlineOverride,
  position = "top",
  className,
}) => {
  const hasBeenOffline = useOfflineFor(OFFLINE_DELAY_MS);
  const isOnline = isOnlineOverride !== undefined ? isOnlineOverride : !hasBeenOffline;
  const insets = useSafeAreaInsets();

  // If online, do not render (Reanimated layout animation smoothly handles exit)
  if (isOnline) {
    return null;
  }

  const isTop = position === "top";
  const enteringAnimation = isTop
    ? SlideInUp.duration(300).springify().damping(18)
    : SlideInDown.duration(300).springify().damping(18);

  const exitingAnimation = isTop ? SlideOutUp.duration(250) : SlideOutDown.duration(250);

  return (
    <View
      pointerEvents="box-none"
      className="absolute left-0 right-0 z-50 items-center justify-center px-4"
      style={{
        top: isTop ? Math.max(insets.top, 12) + 6 : undefined,
        bottom: !isTop ? Math.max(insets.bottom, 12) + 6 : undefined,
      }}
    >
      <Animated.View
        entering={enteringAnimation}
        exiting={exitingAnimation}
        pointerEvents="none"
        className={cn(
          "w-full max-w-md flex-row items-center justify-center px-4 py-2.5 rounded-2xl shadow-xl",
          "bg-red-950/95 border border-red-500/50 backdrop-blur-md",
          className
        )}
      >
        <WifiOff size={16} color="#ef4444" />
        <View className="ml-2.5 flex-col items-center justify-center">
          <Text className="text-white text-xs font-semibold text-center tracking-wide">
            {message}
          </Text>
          {subMessage ? (
            <Text className="text-red-300 text-[10px] text-center font-normal mt-0.5">
              {subMessage}
            </Text>
          ) : null}
        </View>
      </Animated.View>
    </View>
  );
};

export default OfflineBanner;
