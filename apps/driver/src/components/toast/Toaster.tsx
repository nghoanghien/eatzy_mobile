import React, { useCallback, useEffect, useRef, useState } from "react";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AnimatePresence } from "@repo/ui";
import { FullWidthStickyToast } from "./FullWidthStickyToast";
import { LiquidGlassToast } from "./LiquidGlassToast";
import { toastStore, type ToastItem } from "./toast-store";

/** Sonner-style collapsed offsets: older toasts peek out from under the newest one. */
function collapsedOffset(index: number, ids: string[], heights: Record<string, number>): number {
  if (index === 0) return 0;
  const h = (i: number) => heights[ids[i]] || 44;
  if (index === 1) return -(h(1) + 8) + 12;
  if (index === 2) return -(h(1) + h(2) + 16) + 22;
  return -(h(1) + h(2) + 16) + 28;
}

/**
 * Mount once at the root (above navigation). Renders the sticky banners and the floating
 * "dynamic island" stack. Tapping the stack expands it (and pauses the timers) like hover on web.
 */
export function Toaster() {
  const insets = useSafeAreaInsets();
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [expanded, setExpanded] = useState(false);
  const [resetKey, setResetKey] = useState(0);
  const [heights, setHeights] = useState<Record<string, number>>({});
  const collapseTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => toastStore.subscribe(setToasts), []);

  const handleDismiss = useCallback((id: string) => toastStore.dismiss(id), []);
  const handleHeight = useCallback(
    (id: string, h: number) => setHeights((prev) => (prev[id] === h ? prev : { ...prev, [id]: h })),
    []
  );

  const handlePress = useCallback(() => {
    setExpanded((v) => !v);
    setResetKey((k) => k + 1);
    if (collapseTimer.current) clearTimeout(collapseTimer.current);
    // Collapse again a few seconds after the last interaction
    collapseTimer.current = setTimeout(() => setExpanded(false), 6000);
  }, []);

  // Nothing left → make sure we start collapsed next time
  useEffect(() => {
    if (toasts.length === 0) setExpanded(false);
  }, [toasts.length]);

  const sticky = toasts.filter((t) => t.sticky || t.variant === "full-width-sticky");
  const floating = toasts.filter((t) => !t.sticky && t.variant !== "full-width-sticky");
  const ids = floating.map((t) => t.id);

  return (
    <View pointerEvents="box-none" style={{ position: "absolute", top: 0, left: 0, right: 0, zIndex: 99999, elevation: 99999 }}>
      <View pointerEvents="box-none">
        <AnimatePresence>
          {sticky.map((t) => (
            <FullWidthStickyToast key={t.id} toast={t} onDismiss={handleDismiss} />
          ))}
        </AnimatePresence>
      </View>

      <View pointerEvents="box-none" style={{ alignItems: "center", paddingTop: sticky.length > 0 ? 8 : insets.top > 0 ? insets.top - 6 : 0, gap: 8 }}>
        <AnimatePresence>
          {floating.map((t, index) => (
            <LiquidGlassToast
              key={t.id}
              toast={t}
              index={index}
              isTop={index === 0 && sticky.length === 0}
              isExpanded={expanded}
              collapsedY={collapsedOffset(index, ids, heights)}
              isPaused={expanded}
              resetKey={resetKey}
              onPress={handlePress}
              onHeightChange={handleHeight}
              onDismiss={handleDismiss}
            />
          ))}
        </AnimatePresence>
      </View>
    </View>
  );
}
