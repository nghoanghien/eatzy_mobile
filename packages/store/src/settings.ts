import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { zustandStorage } from "./storage";

export interface AppSettingsState {
  keepAwakeWhenOnline: boolean;
  hapticsEnabled: boolean;
  soundEnabled: boolean;
  soundVolume: number;
  setKeepAwakeWhenOnline: (enabled: boolean) => void;
  toggleKeepAwakeWhenOnline: () => void;
  setHapticsEnabled: (enabled: boolean) => void;
  toggleHapticsEnabled: () => void;
  setSoundEnabled: (enabled: boolean) => void;
  toggleSoundEnabled: () => void;
  setSoundVolume: (volume: number) => void;
}

export const useAppSettingsStore = create<AppSettingsState>()(
  persist(
    (set) => ({
      keepAwakeWhenOnline: true, // Mặc định BẬT để giữ màn hình sáng khi online
      hapticsEnabled: true, // Mặc định BẬT phản hồi rung tinh tế
      soundEnabled: true, // Mặc định BẬT âm báo nghiệp vụ
      soundVolume: 1.0, // Âm lượng tương đối (0.0 - 1.0)
      setKeepAwakeWhenOnline: (keepAwakeWhenOnline: boolean) =>
        set({ keepAwakeWhenOnline }),
      toggleKeepAwakeWhenOnline: () =>
        set((state) => ({ keepAwakeWhenOnline: !state.keepAwakeWhenOnline })),
      setHapticsEnabled: (hapticsEnabled: boolean) => set({ hapticsEnabled }),
      toggleHapticsEnabled: () =>
        set((state) => ({ hapticsEnabled: !state.hapticsEnabled })),
      setSoundEnabled: (soundEnabled: boolean) => set({ soundEnabled }),
      toggleSoundEnabled: () =>
        set((state) => ({ soundEnabled: !state.soundEnabled })),
      setSoundVolume: (soundVolume: number) =>
        set({ soundVolume: Math.max(0, Math.min(1, soundVolume)) }),
    }),
    {
      name: "eatzy-app-settings",
      storage: createJSONStorage(() => zustandStorage),
    }
  )
);
