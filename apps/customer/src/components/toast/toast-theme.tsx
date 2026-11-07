import React from "react";
import { ActivityIndicator } from "react-native";
import {
  AlertCircle,
  Check,
  Heart,
  Info,
  MessageCircle,
  Receipt,
  ShoppingBag,
  Sparkles,
  Store,
  User,
} from "@repo/ui";
import type { ToastIconName, ToastItem, ToastTheme } from "./toast-store";

export interface ToastThemeConfig {
  accent: string;
  /** Container tint (same as `bg-[#ECFCCB]/70` on web). */
  background: string;
  /** Soft inner glow colour (`inset 0 0 20px ...`). */
  glow: string;
  border: string;
  badge: string;
  /** Opaque tint for the full-width banner. */
  banner: string;
}

const BORDER = "rgba(255,255,255,0.35)";

/** Colours lifted 1:1 from StructPaper's `THEME_CONFIGS` (+ one rose theme for favourites). */
export const TOAST_THEMES: Record<ToastTheme, ToastThemeConfig> = {
  success: { accent: "#78C841", background: "rgba(236,252,203,0.72)", glow: "rgba(101,163,13,0.30)", border: BORDER, badge: "#78C841", banner: "rgba(236,252,203,0.92)" },
  error: { accent: "#FB4141", background: "rgba(254,226,226,0.72)", glow: "rgba(225,29,72,0.24)", border: BORDER, badge: "#FB4141", banner: "rgba(254,226,226,0.92)" },
  warning: { accent: "#FF9B2F", background: "rgba(254,243,199,0.72)", glow: "rgba(217,119,6,0.26)", border: BORDER, badge: "#FF9B2F", banner: "rgba(254,243,199,0.92)" },
  loading: { accent: "#0284C7", background: "rgba(224,242,254,0.72)", glow: "rgba(2,132,199,0.26)", border: BORDER, badge: "#0284C7", banner: "rgba(224,242,254,0.92)" },
  info: { accent: "#0284C7", background: "rgba(224,242,254,0.72)", glow: "rgba(2,132,199,0.26)", border: BORDER, badge: "#0284C7", banner: "rgba(224,242,254,0.92)" },
  default: { accent: "#1A1A1A", background: "rgba(229,231,235,0.74)", glow: "rgba(0,0,0,0.10)", border: "rgba(209,213,219,0.8)", badge: "#27272A", banner: "rgba(255,255,255,0.92)" },
  rose: { accent: "#F43F5E", background: "rgba(255,228,230,0.74)", glow: "rgba(244,63,94,0.26)", border: BORDER, badge: "#F43F5E", banner: "rgba(255,228,230,0.92)" },
};

export function resolveTheme(toast: Pick<ToastItem, "type" | "theme">): ToastThemeConfig {
  return TOAST_THEMES[toast.theme ?? toast.type] ?? TOAST_THEMES.default;
}

const ICONS: Record<ToastIconName, typeof Heart> = {
  heart: Heart,
  cart: ShoppingBag,
  message: MessageCircle,
  store: Store,
  receipt: Receipt,
  user: User,
};

/** Title and badge colour of the island, from the web library's `--sileo-state-*` variables. */
const TONES: Record<ToastItem["type"], string> = {
  success: "#35C433",
  error: "#FB2C36",
  warning: "#F0B100",
  info: "#00A6F4",
  loading: "#A3A3A3",
  default: "#35C433",
};

export const resolveTone = (type: ToastItem["type"]) => TONES[type] ?? TONES.default;

/** Glyph inside the circular badge. */
export function ToastGlyph({
  toast,
  size = 14,
  color = "#FFFFFF",
}: {
  toast: Pick<ToastItem, "type" | "icon">;
  size?: number;
  color?: string;
}) {
  if (toast.type === "loading") return <ActivityIndicator size="small" color={color} style={{ transform: [{ scale: 0.7 }] }} />;
  if (toast.icon) {
    const Icon = ICONS[toast.icon];
    return <Icon size={size} color={color} strokeWidth={2.8} fill={toast.icon === "heart" ? color : "transparent"} />;
  }
  switch (toast.type) {
    case "success":
      return <Check size={size} color={color} strokeWidth={2.8} />;
    case "error":
      return <AlertCircle size={size} color={color} strokeWidth={2.8} />;
    case "warning":
      return <AlertCircle size={size} color={color} strokeWidth={2.8} />;
    case "info":
      return <Info size={size} color={color} strokeWidth={2.6} />;
    default:
      return <Sparkles size={size} color={color} strokeWidth={2.4} />;
  }
}
