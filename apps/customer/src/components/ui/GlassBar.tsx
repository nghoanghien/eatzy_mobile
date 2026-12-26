import React, { type ReactNode } from "react";
import { View, type Animated } from "react-native";
import { BackdropBlur } from "../../../modules/backdrop-blur";

interface GlassBarProps {
  className?: string;
  /** Fully round ends, for a bar with a single button. */
  round?: boolean;
  /** Fill laid over the blur, when the bar has one. */
  tint?: string;
  /** Average colour of the page behind, for phones that cannot blur. */
  fallbackColor?: string;
  /** See `BackdropBlur`. */
  page?: Animated.Value;
  children: ReactNode;
}

/** Floating bar of the web app: `backdrop-blur-xl` and a thin white border, without a fill of its own. */
export function GlassBar({
  className = "",
  round,
  tint,
  fallbackColor = "rgba(247,247,247,0.98)",
  page,
  children,
}: GlassBarProps) {
  const corners = round ? "rounded-full" : "rounded-[32px]";
  return (
    <View
      className={`${corners} border border-transparent ${className}`}
      style={{ boxShadow: "0 8px 32px rgba(0,0,0,0.12)" }}
    >
      {/* Clipped on its own: the shadows of the buttons may reach over the edge */}
      <View pointerEvents="none" className={`absolute -inset-px overflow-hidden ${corners}`}>
        <BackdropBlur radius={24} fallbackColor={fallbackColor} page={page} />
        {tint && <View className="absolute inset-0" style={{ backgroundColor: tint }} />}
        {/* Over the blur, which would hide the border of the bar itself */}
        <View className={`absolute inset-0 border border-white/40 ${corners}`} />
      </View>
      {children}
    </View>
  );
}
