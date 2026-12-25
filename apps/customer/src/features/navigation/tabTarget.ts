import { makeMutable } from "react-native-reanimated";

/**
 * The page of the bottom bar that should be on screen. It is set on the tap itself, so that the bar and the pages
 * (all of them built already) change at once, before the router has rendered anything.
 */
export const tabTarget = makeMutable("home");
