import { useFonts } from "expo-font";

/**
 * Mobile Font mapping for Antonio & Eatzy fonts (with full Vietnamese patch embedded).
 * In Expo/React Native, these are loaded using useFonts or Font.loadAsync.
 */
export const antonioFonts = {
  "Antonio-Thin": require("../Antonio/Antonio-Thin.ttf"),
  "Antonio-ExtraLight": require("../Antonio/Antonio-ExtraLight.ttf"),
  "Antonio-Light": require("../Antonio/Antonio-Light.ttf"),
  "Antonio-Regular": require("../Antonio/Antonio-Regular.ttf"),
  "Antonio-Medium": require("../Antonio/Antonio-Medium.ttf"),
  "Antonio-SemiBold": require("../Antonio/Antonio-SemiBold.ttf"),
  "Antonio-Bold": require("../Antonio/Antonio-Bold.ttf"),
};

export const fontFamilies = {
  sans: "System",
  anton: "Antonio-Bold",
  bebas: "Antonio-Bold",
  oswald: "Antonio-Medium",
};

/**
 * Centralized hook to load Eatzy brand fonts (Antonio + Vietnamese fallback merged).
 * Sub-apps call this in their root _layout.tsx.
 */
export function useEatzyFonts() {
  const [fontsLoaded, fontError] = useFonts(antonioFonts);
  return { fontsLoaded, fontError };
}

