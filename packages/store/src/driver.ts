import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { zustandStorage } from "./storage";

export interface DriverStoreState {
  isOnline: boolean;
  setIsOnline: (isOnline: boolean) => void;
  toggleOnline: () => void;
}

export const useDriverStore = create<DriverStoreState>()(
  persist(
    (set) => ({
      isOnline: false,
      setIsOnline: (isOnline: boolean) => set({ isOnline }),
      toggleOnline: () => set((state) => ({ isOnline: !state.isOnline })),
    }),
    {
      name: "eatzy-driver-storage",
      storage: createJSONStorage(() => zustandStorage),
    }
  )
);
