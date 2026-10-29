import { useAppSettingsStore } from "@repo/store";

export interface UseHapticsSettingResult {
  hapticsEnabled: boolean;
  setHapticsEnabled: (enabled: boolean) => void;
  toggleHapticsEnabled: () => void;
}

/**
 * Hook to read and toggle user haptic feedback preference.
 * Persisted in MMKV storage via useAppSettingsStore.
 */
export function useHapticsSetting(): UseHapticsSettingResult {
  const hapticsEnabled = useAppSettingsStore((state) => state.hapticsEnabled);
  const setHapticsEnabled = useAppSettingsStore((state) => state.setHapticsEnabled);
  const toggleHapticsEnabled = useAppSettingsStore((state) => state.toggleHapticsEnabled);

  return {
    hapticsEnabled,
    setHapticsEnabled,
    toggleHapticsEnabled,
  };
}
