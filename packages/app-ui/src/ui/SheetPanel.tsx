import React, { type ReactNode } from "react";
import { View, type DimensionValue } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { OverlayPanel } from "@repo/ui";
import { useIsTablet } from "./wide";

interface SheetPanelProps {
  /** As high as what is in it when left out. */
  height?: DimensionValue;
  /** Of one without a height, on a phone. */
  maxHeight?: DimensionValue;
  /** Of the corners. */
  radius?: number;
  /** What is in it keeps clear of the lower edge by itself. */
  isFlush?: boolean;
  /** On a tablet. */
  maxWidth?: number;
  /** On a tablet it comes up from the bottom edge as well, as wide as the screen. */
  isDrawer?: boolean;
  damping?: number;
  stiffness?: number;
  /** Has no grip and stays where it is under a finger. */
  isFixed?: boolean;
  /** Draws the handle itself, and can be pulled down as well. */
  hasOwnGrip?: boolean;
  /** Below the content, on top of what the phone keeps for itself. */
  bottom?: number;
  /** Tailwind classes for the surface. */
  className?: string;
  children: ReactNode;
}

const EDGE = 24;

/** Shows that the sheet can be pulled down. Lies over the free space above the title. */
export const Grip = () => (
  <View pointerEvents="none" className="absolute left-0 right-0 top-2 items-center">
    <View className="h-1.5 w-11 rounded-full bg-gray-400/40" />
  </View>
);

/** Comes up from the bottom edge of a phone. On a tablet it is a window of its own in the middle of the screen. */
export function SheetPanel({
  height,
  maxHeight,
  radius = 40,
  isFlush = false,
  maxWidth = 640,
  isDrawer = false,
  damping,
  stiffness,
  isFixed = false,
  hasOwnGrip = false,
  bottom = 0,
  className = "",
  children,
}: SheetPanelProps) {
  const insets = useSafeAreaInsets();
  const isTablet = useIsTablet();
  // A short one has nothing to be pulled by. As high as the screen, it is a page
  const isTall = height !== "100%" && (height ?? maxHeight) !== undefined;
  const isPullable = !isTablet && !isFixed && (hasOwnGrip || isTall);
  if (!isTablet || isDrawer)
    return (
      <OverlayPanel
        damping={damping}
        stiffness={stiffness}
        isPullable={isPullable}
        className={`overflow-hidden ${className}`}
        style={{
          height: isTablet ? "90%" : height,
          maxHeight,
          borderTopLeftRadius: radius,
          borderTopRightRadius: radius,
          paddingBottom: isFlush ? 0 : insets.bottom + bottom,
        }}
      >
        {children}
        {isPullable && !hasOwnGrip ? <Grip /> : null}
      </OverlayPanel>
    );
  return (
    // As high as the screen, so that it slides all the way out. What is around the window still closes it
    <OverlayPanel
      damping={damping}
      stiffness={stiffness}
      pointerEvents="box-none"
      className="items-center justify-center"
      style={{
        height: "100%",
        paddingTop: insets.top + EDGE,
        paddingBottom: insets.bottom + EDGE,
        paddingHorizontal: EDGE,
      }}
    >
      <View
        className={`w-full overflow-hidden ${className}`}
        style={{ height, maxWidth, maxHeight: "100%", borderRadius: radius, paddingBottom: bottom }}
      >
        {children}
      </View>
    </OverlayPanel>
  );
}
