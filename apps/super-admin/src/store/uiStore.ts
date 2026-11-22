import { create } from "zustand";

interface UIState {
  /** The dashboard sent the user to the stores to add one. */
  wantsNewStore: boolean;
  setWantsNewStore: (wants: boolean) => void;
}

export const useUIStore = create<UIState>((set) => ({
  wantsNewStore: false,
  setWantsNewStore: (wants) => set({ wantsNewStore: wants }),
}));
