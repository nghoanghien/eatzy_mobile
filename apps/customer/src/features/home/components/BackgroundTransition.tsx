import React, { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import { AnimatePresence, MotiView } from "@repo/ui";
import { ImageWithFallback } from "@repo/ui";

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
          <ImageWithFallback src={currentImage} placeholderMode="vertical" className="absolute inset-0 w-full h-full" contentFit="cover" />
        </MotiView>
      </AnimatePresence>

      {/* Overlays */}
      <View style={[StyleSheet.absoluteFill, { backgroundColor: "rgba(0,0,0,0.5)" }]} />
      <View style={[StyleSheet.absoluteFill, { backgroundColor: "rgba(0,0,0,0.12)" }]} />
    </View>
  );
}
