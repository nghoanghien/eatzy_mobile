import React from "react";
import { View } from "react-native";
import { ImageWithFallback } from "@repo/ui";

interface PhotoGlassProps {
  src?: string;
  placeholderMode: "vertical" | "horizontal";
  /** Of the whole photo. */
  width: number;
  height: number;
  /** How white it is. */
  opacity: number;
}

/**
 * Glass over a photo: the same photo, blurred, right on top of the sharp one. For a parent that cuts it off and ends at
 * the lower left corner of the photo.
 */
export function PhotoGlass({ src, placeholderMode, width, height, opacity }: PhotoGlassProps) {
  return (
    <View pointerEvents="none" className="absolute bottom-0 left-0" style={{ width, height }}>
      <ImageWithFallback
        src={src}
        placeholderMode={placeholderMode}
        className="h-full w-full"
        containerClassName="h-full w-full"
        contentFit="cover"
        blurRadius={18}
      />
      <View className="absolute inset-0" style={{ backgroundColor: `rgba(255,255,255,${opacity})` }} />
    </View>
  );
}
