import React, {
  createContext,
  useContext,
  useRef,
  type ReactNode,
  type RefObject,
  type ComponentRef,
} from "react";
import { View, type ViewProps } from "react-native";
import { BlurView, BlurTargetView, type BlurTint, type BlurMethod } from "expo-blur";
import { cssInterop, useColorScheme } from "nativewind";

// Enable NativeWind className support on expo-blur native components
cssInterop(BlurView, { className: "style" });
cssInterop(BlurTargetView, { className: "style" });

export type GlassTargetRef = RefObject<ComponentRef<typeof View> | null>;

const TargetCtx = createContext<GlassTargetRef | null>(null);

/**
 * Hook to access the current GlassTarget ref (if needed for custom blur targets).
 */
export function useGlassTarget(): GlassTargetRef | null {
  return useContext(TargetCtx);
}

export interface GlassTargetProps {
  children: ReactNode;
  className?: string;
}

/**
 * Bọc nội dung nằm PHÍA SAU các lớp kính (đặt 1 lần ở layout chính).
 * Trên Android, BlurView cần ref của BlurTargetView để biết nội dung cần làm mờ.
 */
export function GlassTarget({ children, className = "flex-1" }: GlassTargetProps) {
  const ref = useRef<ComponentRef<typeof View> | null>(null);

  return (
    <TargetCtx.Provider value={ref}>
      <BlurTargetView ref={ref} className={className}>
        {children}
      </BlurTargetView>
    </TargetCtx.Provider>
  );
}

// Mapping Tailwind backdrop-blur-* -> BlurView intensity (0..100)
const LEVEL = {
  none: 0,
  sm: 15,
  DEFAULT: 25,
  md: 40,
  lg: 55,
  xl: 70,
  "2xl": 85,
  "3xl": 100,
} as const;

const BACKDROP_BLUR_REGEX = /(?:^|\s)backdrop-blur(?:-(none|sm|md|lg|xl|2xl|3xl))?(?=\s|$)/;

function parseBackdropBlur(className: string) {
  const match = className.match(BACKDROP_BLUR_REGEX);
  if (!match) {
    return { intensity: LEVEL.md, rest: className.trim() };
  }
  const key = (match[1] ?? "DEFAULT") as keyof typeof LEVEL;
  return {
    intensity: LEVEL[key] ?? LEVEL.md,
    rest: className.replace(BACKDROP_BLUR_REGEX, " ").replace(/\s+/g, " ").trim(),
  };
}

export type GlassProps = ViewProps & {
  className?: string;
  tint?: BlurTint;
  intensity?: number;
  blurMethod?: BlurMethod;
  blurTarget?: GlassTargetRef;
  children?: ReactNode;
};

/**
 * Glass: Component hiệu ứng kính làm mờ (Glassmorphism) chuẩn đa nền tảng (iOS & Android).
 *
 * Tự động đọc class Tailwind `backdrop-blur-*` để quy đổi ra độ mờ (intensity),
 * tự động lấy ref từ GlassTarget bọc ở layout, và tự động đổi tint theo theme (dark/light).
 *
 * @example
 * ```tsx
 * <Glass className="backdrop-blur-xl bg-white/10 dark:bg-black/60 border border-white/20 rounded-3xl p-4">
 *   <Text className="text-white">Nội dung trên kính</Text>
 * </Glass>
 * ```
 */
export function Glass({
  className = "",
  tint,
  intensity: explicitIntensity,
  blurMethod = "dimezisBlurView",
  blurTarget: explicitTarget,
  children,
  ...props
}: GlassProps) {
  const contextTarget = useContext(TargetCtx);
  const target = explicitTarget ?? contextTarget;
  const { colorScheme } = useColorScheme();

  const { intensity: parsedIntensity, rest } = parseBackdropBlur(className);
  const finalIntensity = explicitIntensity !== undefined ? explicitIntensity : parsedIntensity;
  const finalTint = tint ?? (colorScheme === "dark" ? "dark" : "light");

  // Ensure overflow-hidden is always present so border radiuses don't bleed blur
  const combinedClass = rest.includes("overflow-hidden")
    ? rest
    : `overflow-hidden ${rest}`.trim();

  return (
    <BlurView
      blurTarget={target ?? undefined}
      blurMethod={blurMethod}
      intensity={finalIntensity}
      tint={finalTint}
      className={combinedClass}
      {...props}
    >
      {children}
    </BlurView>
  );
}

export default Glass;
