import type { ImageStyle, ViewStyle } from "react-native";

/** Photo of a closed restaurant (web: `grayscale brightness-75`). `filter` is missing from the image typings. */
export const CLOSED_PHOTO = { filter: [{ grayscale: 1 }, { brightness: 0.75 }] } as ImageStyle;

/** The same on a favourite tile (web: `grayscale brightness-[0.8] contrast-[1.1]`). */
export const CLOSED_TILE_PHOTO = {
  filter: [{ grayscale: 1 }, { brightness: 0.8 }, { contrast: 1.1 }],
} as ImageStyle;

/** Green tint of a closed photo (web: `mix-blend-color`). */
export const COLOR_BLEND = { mixBlendMode: "color" } as ViewStyle;
