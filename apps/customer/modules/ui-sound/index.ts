import { Platform } from "react-native";
import { requireNativeModule } from "expo";
import type { UiSoundName } from "@repo/ui";

const native: { play: (name: UiSoundName, volume: number) => void } | null =
  Platform.OS === "android" ? requireNativeModule("EatzyUiSound") : null;

/** Plays one of the sounds made by `render.mjs`. Only Android has them so far. */
export const playNativeSound = (name: UiSoundName, volume: number) => native?.play(name, volume);
