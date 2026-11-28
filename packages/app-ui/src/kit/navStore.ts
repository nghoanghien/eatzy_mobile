import { create } from "zustand";

interface NavState {
  /** The floating bar leaves while a page is scrolled down. */
  isNavVisible: boolean;
  setNavVisible: (isVisible: boolean) => void;
  /** Kept away whatever the pages scroll, for instance while a driver carries an order. */
  isNavHeld: boolean;
  holdNav: (isHeld: boolean) => void;
  /** Another page lies over the one of the tab. Apart from the above, so that a header can stay where it is meanwhile. */
  isCovered: boolean;
  setCovered: (isCovered: boolean) => void;
}

/** Whether the bar is on the screen. */
export const isBarUp = (s: NavState) => s.isNavVisible && !s.isNavHeld && !s.isCovered;

export const useNavStore = create<NavState>((set, get) => ({
  isNavVisible: true,
  // Asked for at every step of a scroll
  setNavVisible: (isVisible) => {
    if (get().isNavVisible !== isVisible) set({ isNavVisible: isVisible });
  },
  isNavHeld: false,
  holdNav: (isHeld) => set({ isNavHeld: isHeld }),
  isCovered: false,
  setCovered: (isCovered) => set({ isCovered }),
}));
