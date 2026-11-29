import { requireOptionalNativeModule } from "expo";
import type { UiSoundName } from "@repo/ui";

/** Not there in an app that was built before it, which then stays silent. */
const native = requireOptionalNativeModule<{ play: (name: UiSoundName, volume: number) => void }>("EatzyUiSound");

/** Plays one of the sounds made by `render.mjs`. */
export const playNativeSound = (name: UiSoundName, volume: number) => native?.play(name, volume);
