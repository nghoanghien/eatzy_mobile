import { create } from "zustand";

interface NavState {
  /** The floating bar leaves while a page is scrolled down. */
  isNavVisible: boolean;
  setNavVisible: (isVisible: boolean) => void;
}

export const useNavStore = create<NavState>((set, get) => ({
  isNavVisible: true,
  // Asked for at every step of a scroll
  setNavVisible: (isVisible) => {
    if (get().isNavVisible !== isVisible) set({ isNavVisible: isVisible });
  },
}));
