import { create } from "zustand";
import { tellOverlay } from "@repo/ui";

/** The list of notifications is one sheet for all the pages. */
export const useInboxStore = create<{ isOpen: boolean }>(() => ({ isOpen: false }));

export const INBOX_OVERLAY = "inbox";

// The sheet moves at the tap, before React has rendered anything
const set = (isOpen: boolean) => {
  tellOverlay(INBOX_OVERLAY, isOpen);
  useInboxStore.setState({ isOpen });
};
export const inbox = { open: () => set(true), close: () => set(false) };
