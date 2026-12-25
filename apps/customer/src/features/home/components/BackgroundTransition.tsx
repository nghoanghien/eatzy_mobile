import React, { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import { AnimatePresence, MotiView } from "@repo/ui";
import { ImageWithFallback } from "@repo/ui";
import { Scrim } from "@/components/ui/Scrim";

interface BackgroundTransitionProps {
  imageUrl: string;
  categoryName?: string;
}

/**
 * Full-bleed category photo with a cross-fade whenever the active category changes.
 * Mirrors the web `BackgroundTransition` (fixed, -z-10) with the same 3 dark overlays.
 */
export default function BackgroundTransition({ imageUrl }: BackgroundTransitionProps) {
  const [currentImage, setCurrentImage] = useState(imageUrl);

  useEffect(() => {
    if (imageUrl !== currentImage) setCurrentImage(imageUrl);
  }, [imageUrl, currentImage]);

  return (
    <View style={StyleSheet.absoluteFill} className="bg-[#1A1A1A] overflow-hidden" pointerEvents="none">
      <AnimatePresence>
        <MotiView
          key={currentImage}
          from={{ opacity: 0, scale: 1.05 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 1.1 }}
          transition={{ type: "timing", duration: 800 }}
          style={StyleSheet.absoluteFill}
        >
          <ImageWithFallback src={currentImage} placeholderMode="vertical" containerClassName="absolute inset-0" className="w-full h-full" contentFit="cover" />
        </MotiView>
      </AnimatePresence>

      {/* Overlays */}
      <View style={[StyleSheet.absoluteFill, { backgroundColor: "rgba(0,0,0,0.5)" }]} />
      <Scrim to="b" from="rgba(0,0,0,0.1)" via="rgba(0,0,0,0)" end="rgba(0,0,0,0.2)" />
      {/* Vignette: `radial-gradient(ellipse at center, transparent 20%, rgba(0,0,0,.5) 100%)` approximated with edge scrims */}
      <Scrim to="r" from="rgba(0,0,0,0.35)" end="rgba(0,0,0,0)" style={{ right: undefined, width: "45%" }} />
      <Scrim to="l" from="rgba(0,0,0,0.35)" end="rgba(0,0,0,0)" style={{ left: undefined, width: "45%" }} />
      <Scrim to="t" from="rgba(0,0,0,0.3)" end="rgba(0,0,0,0)" style={{ top: undefined, height: "35%" }} />
    </View>
  );
}
