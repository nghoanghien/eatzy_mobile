import React, { useEffect, type ReactNode } from "react";
import { Keyboard, StyleSheet, View } from "react-native";
import { router } from "expo-router";
import { create } from "zustand";
import { Overlay, tellOverlay } from "@repo/ui";
import { useIdleReady } from "../hooks/useIdleReady";
import { FirstOpen } from "../ui/FirstOpen";

const NAME = "messages";
/** After the pages of the tabs, see `useReadyTabs`. */
const PREPARE_MS = 4400;
/** By then it is out of sight. */
const CLEAN_UP_MS = 400;

interface MessagesState {
  isOpen: boolean;
  /** The chat it was opened with. Going back from there leaves the messages. */
  orderId?: number;
}

export const useMessagesStore = create<MessagesState>(() => ({ isOpen: false }));

let isMounted = false;
/** Opens the chat of an order in the prepared page, without waiting for React. */
export const linkedChat: { open: ((orderId: number) => void) | null } = { open: null };

/** Shows the messages, or the chat of an order. */
export function openMessages(orderId?: number) {
  if (!isMounted) return router.push({ pathname: "/messages", params: orderId ? { orderId: String(orderId) } : {} });
  tellOverlay(NAME, true);
  if (orderId) linkedChat.open?.(orderId);
  useMessagesStore.setState({ isOpen: true, orderId });
}

export function closeMessages() {
  // The composer stays mounted, and so would the keyboard
  Keyboard.dismiss();
  tellOverlay(NAME, false);
  useMessagesStore.setState({ isOpen: false });
}

/**
 * The messages, over everything else: as a page of the navigator nothing answered the tap until they were built, and
 * the page below had to be drawn again on the way back. The empty page waits for the tap, see `FirstOpen`. `children` is the `MessagesScreen` of the app.
 */
export function MessagesLayer({ children }: { children: ReactNode }) {
  const isOpen = useMessagesStore((s) => s.isOpen);
  const isPrepared = useIdleReady(PREPARE_MS);
  useEffect(() => {
    isMounted = true;
    return () => {
      isMounted = false;
      useMessagesStore.setState({ isOpen: false, orderId: undefined });
    };
  }, []);
  useEffect(() => {
    if (isOpen) return;
    const timer = setTimeout(() => useMessagesStore.setState({ orderId: undefined }), CLEAN_UP_MS);
    return () => clearTimeout(timer);
  }, [isOpen]);
  return (
    <Overlay
      name={NAME}
      visible={isOpen}
      keepMounted={isPrepared}
      opaque
      animationType="page"
      onRequestClose={closeMessages}
    >
      <View style={styles.page}>
        <FirstOpen>{children}</FirstOpen>
      </View>
    </Overlay>
  );
}

const styles = StyleSheet.create({ page: { flex: 1, backgroundColor: "#F7F7F7" } });
