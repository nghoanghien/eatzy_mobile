import type { ImageStyle } from "react-native";

/** Photo of a closed restaurant (web: `grayscale brightness-75`). `filter` is missing from the image typings. */
export const CLOSED_PHOTO = { filter: [{ grayscale: 1 }, { brightness: 0.75 }] } as ImageStyle;
