import React, { type ReactNode } from "react";
import { View, type DimensionValue } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { OverlayPanel } from "@repo/ui";
import { useIsTablet } from "./wide";

interface SheetPanelProps {
  /** As high as what is in it when left out. */
  height?: DimensionValue;
  /** On a tablet. */
  maxWidth?: number;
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
  maxWidth = 640,
  damping,
  stiffness,
  bottom = 0,
  className = "",
  children,
}: SheetPanelProps) {
  const insets = useSafeAreaInsets();
  const isTablet = useIsTablet();
  if (!isTablet)
    return (
      <OverlayPanel
        damping={damping}
        stiffness={stiffness}
        className={`overflow-hidden rounded-t-[40px] ${className}`}
        style={{ height, paddingBottom: insets.bottom + bottom }}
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
        className={`w-full overflow-hidden rounded-[40px] ${className}`}
        style={{ height, maxWidth, maxHeight: "100%", paddingBottom: bottom }}
      >
        {children}
      </View>
    </OverlayPanel>
  );
}
