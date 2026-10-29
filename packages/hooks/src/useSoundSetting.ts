import { useAppSettingsStore } from "@repo/store";

export interface UseSoundSettingResult {
  soundEnabled: boolean;
  soundVolume: number;
  setSoundEnabled: (enabled: boolean) => void;
  toggleSoundEnabled: () => void;
  setSoundVolume: (volume: number) => void;
}

/**
 * Hook to read and toggle in-app sound alert settings.
 * Persisted synchronously in MMKV via useAppSettingsStore.
 */
export function useSoundSetting(): UseSoundSettingResult {
  const soundEnabled = useAppSettingsStore((state) => state.soundEnabled);
  const soundVolume = useAppSettingsStore((state) => state.soundVolume);
  const setSoundEnabled = useAppSettingsStore((state) => state.setSoundEnabled);
  const toggleSoundEnabled = useAppSettingsStore((state) => state.toggleSoundEnabled);
  const setSoundVolume = useAppSettingsStore((state) => state.setSoundVolume);

  return {
    soundEnabled,
    soundVolume,
    setSoundEnabled,
    toggleSoundEnabled,
    setSoundVolume,
  };
}
