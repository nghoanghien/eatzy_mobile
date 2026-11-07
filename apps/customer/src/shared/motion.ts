import { Easing } from "react-native-reanimated";

/** `ease: [0.33, 1, 0.68, 1]`: the ease-out curve the web app uses for almost every transition. */
export const EASE_WEB = Easing.bezier(0.33, 1, 0.68, 1);
/** framer-motion `easeInOut`, used by the looping hints. */
export const EASE_IN_OUT = Easing.bezier(0.42, 0, 0.58, 1);

/** Timing transition with the web curve, for Moti's `transition` prop. */
export const webTiming = (duration: number, delay = 0) =>
  ({ type: "timing", duration, delay, easing: EASE_WEB }) as const;
