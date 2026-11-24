import { create } from "zustand";

/** The list of notifications is one sheet for all the pages. */
export const useInboxStore = create<{ isOpen: boolean }>(() => ({ isOpen: false }));

export const inbox = {
  open: () => useInboxStore.setState({ isOpen: true }),
  close: () => useInboxStore.setState({ isOpen: false }),
};
