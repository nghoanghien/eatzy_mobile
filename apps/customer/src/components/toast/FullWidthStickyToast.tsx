import React from "react";
import { Pressable, Text, View } from "react-native";
import { BlurView } from "expo-blur";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { MotiView, X } from "@repo/ui";
import type { ToastItem } from "./toast-store";
import { ToastGlyph, resolveTheme } from "./toast-theme";

interface FullWidthStickyToastProps {
  toast: ToastItem;
  onDismiss: (id: string) => void;
}

/** Full-width banner pinned under the status bar (offline, session, maintenance...). Same look as StructPaper's. */
export function FullWidthStickyToast({ toast, onDismiss }: FullWidthStickyToastProps) {
  const insets = useSafeAreaInsets();
  const theme = resolveTheme(toast);
  const { id, title, description, action, dismissible = true } = toast;
  const cleanTitle = title.endsWith(":") ? title.slice(0, -1).trim() : title;

  return (
    <MotiView
      from={{ translateY: -48, opacity: 0 }}
      animate={{ translateY: 0, opacity: 1 }}
      exit={{ translateY: -48, opacity: 0 }}
      transition={{ type: "spring", stiffness: 400, damping: 30 }}
      style={{ backgroundColor: theme.banner, paddingTop: insets.top, borderBottomWidth: 1, borderBottomColor: "rgba(0,0,0,0.1)", overflow: "hidden" }}
    >
      <BlurView intensity={30} tint="light" experimentalBlurMethod="dimezisBlurView" style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }} />
      <View className="h-10 flex-row items-center justify-between px-3.5">
        <View className="flex-row items-center gap-2.5 flex-1 min-w-0">
          <View className="w-5 h-5 rounded-full items-center justify-center" style={{ backgroundColor: theme.badge }}>
            <ToastGlyph toast={toast} size={12} />
          </View>
          <Text numberOfLines={1} className="flex-1 text-zinc-950">
            <Text className="font-extrabold text-xs">{cleanTitle}</Text>
            {description ? <Text className="text-[11px] font-medium text-zinc-700">{`  ·  ${description}`}</Text> : null}
          </Text>
        </View>
        <View className="flex-row items-center gap-2 ml-2">
          {action && (
            <Pressable
              onPress={() => {
                action.onClick();
                onDismiss(id);
              }}
              className="px-2.5 py-1 rounded-lg bg-zinc-950 active:opacity-80"
            >
              <Text className="text-[11px] font-extrabold text-white">{action.label}</Text>
            </Pressable>
          )}
          {dismissible && (
            <Pressable onPress={() => onDismiss(id)} hitSlop={8} className="w-6 h-6 rounded-full bg-black/5 items-center justify-center">
              <X size={14} color="#52525B" strokeWidth={2.4} />
            </Pressable>
          )}
        </View>
      </View>
    </MotiView>
  );
}
