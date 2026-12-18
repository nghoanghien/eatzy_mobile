import { Platform, type ViewStyle } from "react-native";

/**
 * The shadow of something that is on a page many times and scrolls. Android draws this one by itself; a `boxShadow` it
 * blurs anew with every frame. `box` is what the others get. Lifted views lie over the ones next to them.
 */
export const lift = (height: number, box: string, color = "rgba(0,0,0,0.55)"): ViewStyle =>
  Platform.OS === "android" ? { elevation: height, shadowColor: color } : { boxShadow: box };
