import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { zustandStorage } from "./storage";

export interface DriverStoreState {
  isOnline: boolean;
  authFailedInBackground: boolean;
  setIsOnline: (isOnline: boolean) => void;
  toggleOnline: () => void;
  setAuthFailedInBackground: (failed: boolean) => void;
  clearAuthFailedInBackground: () => void;
}

export const useDriverStore = create<DriverStoreState>()(
  persist(
    (set) => ({
      isOnline: false,
      authFailedInBackground: false,
      setIsOnline: (isOnline: boolean) => set({ isOnline }),
      toggleOnline: () => set((state) => ({ isOnline: !state.isOnline })),
      setAuthFailedInBackground: (authFailedInBackground: boolean) =>
        set({ authFailedInBackground }),
      clearAuthFailedInBackground: () =>
        set({ authFailedInBackground: false }),
    }),
    {
      name: "eatzy-driver-storage",
      storage: createJSONStorage(() => zustandStorage),
    }
  )
);
