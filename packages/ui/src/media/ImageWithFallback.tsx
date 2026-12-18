import React, { useState, useEffect, useRef } from "react";
import { View } from "react-native";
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

// Pleasant warm/dark placeholder blurhash for Eatzy
const DEFAULT_BLURHASH = "L6PZfSi_.AyE_3t7t7R**0o#DgR4";

/** Width over height from which on the wide pattern is used: only there "my.Eatzy" is in the middle of a square. */
const WIDE_FROM = 0.8;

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
  /** The photo lies over all of the pattern, which is not drawn any more then. */
  const [isCovered, setIsCovered] = useState(false);
  const coverTimer = useRef<ReturnType<typeof setTimeout>>();
  const [measured, setMeasured] = useState<"vertical" | "horizontal" | null>(null);

  // Normalize source from either source or src prop
  const rawSource = source ?? src;

  // Reset error state when source changes
  useEffect(() => {
    setHasError(false);
    setIsCovered(false);
    return () => clearTimeout(coverTimer.current);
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
    const fadeMs = typeof transition === "number" ? transition : 700;
    return (
      <View
        className={cn("overflow-hidden relative bg-zinc-900", containerClassName)}
        onLayout={({ nativeEvent: { layout } }) => {
          if (!layout.width || !layout.height) return;
          const next = layout.width / layout.height >= WIDE_FROM ? "horizontal" : "vertical";
          if (next !== shape) setMeasured(next);
        }}
      >
        {isCovered ? null : (
          <>
            <ExpoImage source={placeholderImages[shape]} contentFit="cover" className="absolute inset-0" />
            {/* Web: `opacity-40`. Android draws a see-through image aside first, which made long lists of photos stutter */}
            <View className="absolute inset-0 bg-zinc-900/60" />
          </>
        )}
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
              setIsCovered(false);
              onError?.(e);
            }}
            onLoad={(e) => {
              clearTimeout(coverTimer.current);
              if (contentFit === "cover") coverTimer.current = setTimeout(() => setIsCovered(true), fadeMs + 100);
              onLoad?.(e);
            }}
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

export const EatzyImage = ImageWithFallback;
export default ImageWithFallback;
