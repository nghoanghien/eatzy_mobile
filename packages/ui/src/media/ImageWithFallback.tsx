import React, { useState, useEffect } from "react";
import { Image, StyleSheet, View } from "react-native";
import {
  Image as ExpoImage,
  type ImageProps as ExpoImageProps,
  type ImageSource,
  type ImageContentFit,
} from "expo-image";
import { cssInterop } from "nativewind";
import { Utensils, User } from "lucide-react-native";
import { cn } from "../tailwind";

cssInterop(ExpoImage, { className: "style" });

// Dedicated brand placeholder assets copied directly from Eatzy Web
export const placeholderImages = {
  vertical: require("../assets/placeholders/vertical_placeholder.jpg"),
  horizontal: require("../assets/placeholders/horizontal_placeholder.jpg"),
  backgroundPattern: require("../assets/placeholders/background_pattern.jpg"),
  backgroundPatternLight: require("../assets/placeholders/background_pattern_light.jpg"),
};

/** The patterns as they lie behind a photo (web: `opacity-40` on zinc-900), in one picture: one plain view draws it. */
let darkPatterns = {
  vertical: require("../assets/placeholders/vertical_placeholder_dark.jpg"),
  horizontal: require("../assets/placeholders/horizontal_placeholder_dark.jpg"),
};
/** An app with a pattern of its own says so when it starts. */
export const configurePatterns = (patterns: { vertical: number; horizontal: number }) => {
  darkPatterns = patterns;
};

// Pleasant warm/dark placeholder blurhash for Eatzy
const DEFAULT_BLURHASH = "L6PZfSi_.AyE_3t7t7R**0o#DgR4";

/** A drawing: the phone would fill all its shapes again with every frame, which a list on the move has no time for. */
const isDrawing = (source?: ImageSource | number) =>
  typeof source === "object" && /\/svg\b|\.svg\b/.test(source.uri ?? "");

/** Width over height from which on the wide pattern is used: only there "my.Eatzy" is in the middle of a square. */
const WIDE_FROM = 0.8;
/** A card that asks for the tall one has a name at its foot. "my.Eatzy" is above it there, so only a square goes without. */
const TALL_UNTIL = 0.95;

export type PlaceholderMode = "food" | "horizontal" | "vertical" | "avatar" | "icon";

export type ImageWithFallbackProps = Omit<ExpoImageProps, "source"> & {
  /**
   * Source for the image. Can be:
   * - A URL string: "https://..."
   * - A local asset require: require('./image.png')
   * - An expo-image ImageSource object: { uri: "https://..." }
   */
  source?: ImageSource | string | number | null;
  /**
   * Alias for `source` to match web / next/image syntax seamlessly.
   */
  src?: string | null;
  /**
   * Fallback source to load if the main image fails.
   */
  fallbackSource?: ImageSource | string | number;
  /**
   * Visual preset mode for placeholders when image is empty or loading failed.
   * - "vertical" / "horizontal": The dark Eatzy pattern (opacity-40). Which of the two it is follows the measured shape
   *   of the box; the mode is the guess for the first frame.
   * - "avatar": Circular user avatar with User icon.
   * - "food": The dark Eatzy pattern as well.
   * - "icon": Compact icon placeholder.
   * @default "food"
   */
  placeholderMode?: PlaceholderMode;
  /**
   * Custom Tailwind classes for the outer wrapper container.
   */
  containerClassName?: string;
  /**
   * Custom Blurhash string for smooth progressive loading.
   */
  blurhash?: string;
};

/**
 * ImageWithFallback (EatzyImage)
 *
 * High-performance mobile image component powered by `expo-image`.
 * Features:
 * - Uses exact brand placeholder images (`vertical_placeholder.jpg`, `horizontal_placeholder.jpg`)
 * - Native Memory & Disk caching (`cachePolicy="memory-disk"`)
 * - Progressive Blurhash placeholder with cross-fade transition
 * - Graceful multi-mode fallback (Food, Avatar, Horizontal, Vertical, Icon)
 * - Dual API compatibility (accepts either `source` or `src`)
 * - Full NativeWind v4 styling support via `className` and `containerClassName`
 */
export const ImageWithFallback: React.FC<ImageWithFallbackProps> = ({
  source,
  src,
  fallbackSource,
  placeholderMode = "food",
  className,
  containerClassName,
  blurhash = DEFAULT_BLURHASH,
  contentFit = "cover",
  cachePolicy = "memory-disk",
  transition,
  style,
  onError,
  onLoad,
  ...props
}) => {
  const [hasError, setHasError] = useState(false);
  const [measured, setMeasured] = useState<"vertical" | "horizontal" | null>(null);

  // Normalize source from either source or src prop
  const rawSource = source ?? src;

  // Reset error state when source changes
  useEffect(() => {
    setHasError(false);
  }, [rawSource]);

  // Validate source
  const isValid = Boolean(
    rawSource &&
      (typeof rawSource === "number" ||
        (typeof rawSource === "string" && rawSource.trim() !== "") ||
        (typeof rawSource === "object" && Boolean((rawSource as any)?.uri)))
  );

  const normalizedSource: ImageSource | number | undefined = (() => {
    if (!isValid || hasError) {
      if (fallbackSource) {
        if (typeof fallbackSource === "string") return { uri: fallbackSource };
        return fallbackSource;
      }
      return undefined;
    }
    if (typeof rawSource === "string") {
      return { uri: rawSource };
    }
    return rawSource as ImageSource | number;
  })();

  const renderPlaceholder = () => {
    switch (placeholderMode) {
      case "avatar":
        return (
          <View className="flex-1 items-center justify-center bg-dark-card border border-dark-border rounded-full">
            <User size={24} color="#8A94A6" />
          </View>
        );
      default:
        return (
          <View className="flex-1 items-center justify-center bg-dark-card border border-dark-border p-2">
            <Utensils size={16} color="#8A94A6" />
          </View>
        );
    }
  };

  // Web: the brand pattern always sits underneath, the photo fades in over it (or never shows up)
  if (placeholderMode !== "avatar" && placeholderMode !== "icon") {
    const shape = measured ?? (placeholderMode === "vertical" ? "vertical" : "horizontal");
    const imageClass = cn("w-full h-full", className);
    return (
      <View
        className={cn("overflow-hidden relative bg-zinc-900", containerClassName)}
        onLayout={({ nativeEvent: { layout } }) => {
          if (!layout.width || !layout.height) return;
          const wideFrom = placeholderMode === "vertical" ? TALL_UNTIL : WIDE_FROM;
          const next = layout.width / layout.height >= wideFrom ? "horizontal" : "vertical";
          if (next !== shape) setMeasured(next);
        }}
      >
        {/* Stays below the photo: one that was loaded out of sight only fades in once it is scrolled to */}
        <Image source={darkPatterns[shape]} resizeMode="cover" fadeDuration={0} style={styles.pattern} />
        {normalizedSource ? (
          <ExpoImage
            source={normalizedSource}
            contentFit={contentFit}
            cachePolicy={cachePolicy}
            transition={transition ?? 700}
            className={imageClass}
            style={style}
            onError={(e) => {
              setHasError(true);
              onError?.(e);
            }}
            onLoad={onLoad}
            {...props}
          />
        ) : (
          <View className={imageClass} />
        )}
      </View>
    );
  }

  // If there's no valid source and no fallback image source, display UI placeholder
  if (!normalizedSource) {
    return (
      <View
        className={cn(
          "overflow-hidden bg-dark-card",
          placeholderMode === "avatar" && "rounded-full",
          containerClassName
        )}
      >
        {renderPlaceholder()}
      </View>
    );
  }

  return (
    <View
      renderToHardwareTextureAndroid={isDrawing(normalizedSource)}
      className={cn(
        "overflow-hidden relative bg-dark-card",
        placeholderMode === "avatar" && "rounded-full",
        containerClassName
      )}
    >
      <ExpoImage
        source={normalizedSource}
        placeholder={{ blurhash }}
        contentFit={contentFit}
        cachePolicy={cachePolicy}
        transition={transition ?? 300}
        className={cn("w-full h-full", className)}
        style={style}
        onError={(e) => {
          setHasError(true);
          onError?.(e);
        }}
        onLoad={(e) => {
          setHasError(false);
          onLoad?.(e);
        }}
        {...props}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  pattern: { position: "absolute", top: 0, left: 0, width: "100%", height: "100%" },
});

export const EatzyImage = ImageWithFallback;
export default ImageWithFallback;
