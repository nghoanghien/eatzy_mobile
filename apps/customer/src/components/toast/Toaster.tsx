import React, { useCallback, useEffect, useState } from "react";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AnimatePresence } from "@repo/ui";
import { FullWidthStickyToast } from "./FullWidthStickyToast";
import { IslandToast } from "./IslandToast";
import { toastStore, type ToastItem } from "./toast-store";

/** Mount once at the root (above navigation). Renders the sticky banners and the "dynamic island" toast. */
export function Toaster() {
  const insets = useSafeAreaInsets();
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  useEffect(() => toastStore.subscribe(setToasts), []);

  const handleDismiss = useCallback((id: string) => toastStore.dismiss(id), []);

  const isSticky = (t: ToastItem) => t.sticky || t.variant === "full-width-sticky";
  const sticky = toasts.filter(isSticky);
  const floating = toasts.filter((t) => !isSticky(t));

  return (
    <View pointerEvents="box-none" style={{ position: "absolute", top: 0, left: 0, right: 0, zIndex: 99999, elevation: 99999 }}>
      <View pointerEvents="box-none">
        <AnimatePresence>
          {sticky.map((t) => (
            <FullWidthStickyToast key={t.id} toast={t} onDismiss={handleDismiss} />
          ))}
        </AnimatePresence>
      </View>

      <View
        pointerEvents="box-none"
        style={{ position: "absolute", left: 0, right: 0, top: insets.top + 12 + sticky.length * 40, alignItems: "center" }}
      >
        {floating.map((t) => (
          <IslandToast key={t.id} toast={t} onDismiss={handleDismiss} />
        ))}
      </View>
    </View>
  );
}
