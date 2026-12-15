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
  /** Below the content, on top of what the phone keeps for itself. */
  bottom?: number;
  /** Tailwind classes for the surface. */
  className?: string;
  children: ReactNode;
}

const EDGE = 24;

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
  bottom = 0,
  className = "",
  children,
}: SheetPanelProps) {
  const insets = useSafeAreaInsets();
  const isTablet = useIsTablet();
  if (!isTablet || isDrawer)
    return (
      <OverlayPanel
        damping={damping}
        stiffness={stiffness}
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
