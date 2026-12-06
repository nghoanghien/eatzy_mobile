import React, { useEffect, useState } from "react";
import { Dimensions, StyleSheet, View } from "react-native";
import { Image } from "expo-image";
import Svg, { Defs, RadialGradient, Rect, Stop } from "react-native-svg";
import { AnimatePresence, ImageWithFallback, MotiView } from "@repo/ui";
import { Scrim, webTiming } from "@repo/app-ui";

interface BackgroundTransitionProps {
  imageUrl: string;
  categoryName?: string;
}

/**
 * Full-bleed category photo with a cross-fade whenever the active category changes.
 * Mirrors the web `BackgroundTransition` (fixed, -z-10) with the same 3 dark overlays.
 */
function BackgroundTransition({ imageUrl }: BackgroundTransitionProps) {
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
          transition={webTiming(800)}
          style={StyleSheet.absoluteFill}
        >
          <ImageWithFallback src={currentImage} placeholderMode="vertical" containerClassName="absolute inset-0" className="w-full h-full" contentFit="cover" />
          {/* `blur(10px)` -> `blur(0)`: a blurred copy that fades away, instead of re-blurring every frame */}
          <MotiView from={{ opacity: 1 }} animate={{ opacity: 0 }} transition={webTiming(800)} style={StyleSheet.absoluteFill}>
            <Image source={{ uri: currentImage }} blurRadius={10} contentFit="cover" style={StyleSheet.absoluteFill} />
          </MotiView>
        </MotiView>
      </AnimatePresence>

      <BackgroundOverlays />
    </View>
  );
}

/** Static dark layers, kept out of the cross-fade so they are only drawn once. */
const BackgroundOverlays = React.memo(function BackgroundOverlays() {
  // A drawing keeps the size it was first drawn in: when a tablet is turned it is made again, once the page has its new size
  const [{ width, height }, setSize] = useState(() => Dimensions.get("window"));
  return (
    <>
      <View
        style={[StyleSheet.absoluteFill, { backgroundColor: "rgba(0,0,0,0.5)" }]}
        onLayout={({ nativeEvent: { layout } }) =>
          setSize((old) => (old.width === layout.width && old.height === layout.height ? old : { ...old, ...layout }))
        }
      />
      <Scrim to="b" from="rgba(0,0,0,0.1)" via="rgba(0,0,0,0)" end="rgba(0,0,0,0.2)" />
      {/* `radial-gradient(ellipse at center, transparent 20%, rgba(0,0,0,.5) 100%)`: CSS sizes it to the farthest corner (√2) */}
      <Svg key={`${width}x${height}`} width={width} height={height} style={StyleSheet.absoluteFill}>
        <Defs>
          <RadialGradient id="vignette" cx="50%" cy="50%" rx="70.7%" ry="70.7%">
            <Stop offset="0.2" stopColor="#000" stopOpacity={0} />
            <Stop offset="1" stopColor="#000" stopOpacity={0.5} />
          </RadialGradient>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#vignette)" />
      </Svg>
    </>
  );
});

export default React.memo(BackgroundTransition);
