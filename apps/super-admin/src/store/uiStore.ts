import { create } from "zustand";

interface UIState {
  /** The floating bar leaves while a list is scrolled down. */
  isNavVisible: boolean;
  setNavVisible: (isVisible: boolean) => void;
  /** The dashboard sent the user to the stores to add one. */
  wantsNewStore: boolean;
  setWantsNewStore: (wants: boolean) => void;
}

export const useUIStore = create<UIState>((set, get) => ({
  isNavVisible: true,
  // Asked for at every step of a scroll
  setNavVisible: (isVisible) => {
    if (get().isNavVisible !== isVisible) set({ isNavVisible: isVisible });
  },
  wantsNewStore: false,
  setWantsNewStore: (wants) => set({ wantsNewStore: wants }),
}));
