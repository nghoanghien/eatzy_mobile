import { create } from "zustand";

export interface RestaurantStoreState {
  isStoreOpen: boolean;
  setIsStoreOpen: (isStoreOpen: boolean) => void;
  toggleStoreOpen: () => void;
}

export const useRestaurantStore = create<RestaurantStoreState>((set) => ({
  isStoreOpen: true,
  setIsStoreOpen: (isStoreOpen: boolean) => set({ isStoreOpen }),
  toggleStoreOpen: () => set((state) => ({ isStoreOpen: !state.isStoreOpen })),
}));
