import React, { useEffect, type ReactNode } from "react";
import { Keyboard } from "react-native";
import { router } from "expo-router";
import { create } from "zustand";
import { Overlay, tellOverlay } from "@repo/ui";
import { useIdleReady } from "../hooks/useIdleReady";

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

/**
 * Shows the messages, or the chat of an order. Where they are not prepared (on a tablet) they are a page of their own,
 * which gets to know where it was opened `from`.
 */
export function openMessages(orderId?: number, from?: string) {
  if (!isMounted) {
    const params = orderId ? { orderId: String(orderId), ...(from ? { from } : {}) } : {};
    return router.push({ pathname: "/messages", params });
  }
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
 * The messages of a phone, over everything else and built ahead: as a page of the navigator they were built after the tap,
 * and the page below had to be drawn again on the way back. `children` is the `MessagesScreen` of the app.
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
      {children}
    </Overlay>
  );
}
