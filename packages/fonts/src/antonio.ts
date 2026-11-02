import { useFonts } from "expo-font";
import {
  Inter_100Thin,
  Inter_200ExtraLight,
  Inter_300Light,
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  Inter_800ExtraBold,
  Inter_900Black,
} from "@expo-google-fonts/inter";

/**
 * Complete Eatzy Font Mapping:
 * - Antonio: 7 weights (Headlines, Numbers, Anton Brand)
 * - Inter: 9 weights (Primary Brand Sans, matching eatzy_frontend)
 * - BigShoulders: 5 weights (Vietnamese unicode glyph patch matching web)
 */
export const eatzyFonts = {
  // --- 1. Antonio Fonts (Brand Display & Numbers) ---
  "Antonio-Thin": require("../Antonio/Antonio-Thin.ttf"),
  "Antonio-ExtraLight": require("../Antonio/Antonio-ExtraLight.ttf"),
  "Antonio-Light": require("../Antonio/Antonio-Light.ttf"),
  "Antonio-Regular": require("../Antonio/Antonio-Regular.ttf"),
  "Antonio-Medium": require("../Antonio/Antonio-Medium.ttf"),
  "Antonio-SemiBold": require("../Antonio/Antonio-SemiBold.ttf"),
  "Antonio-Bold": require("../Antonio/Antonio-Bold.ttf"),

  // Direct aliases for "Anton" / "Antonio"
  "Anton": require("../Antonio/Antonio-Bold.ttf"),
  "Antonio": require("../Antonio/Antonio-Bold.ttf"),

  // --- 2. Big Shoulders Display (Vietnamese glyph fallback matching web) ---
  "BigShoulders-Regular": require("../Patch/BigShoulders-Regular.ttf"),
  "BigShoulders-SemiBold": require("../Patch/BigShoulders-SemiBold.ttf"),
  "BigShoulders-Bold": require("../Patch/BigShoulders-Bold.ttf"),
  "BigShoulders-ExtraBold": require("../Patch/BigShoulders-ExtraBold.ttf"),
  "BigShoulders-Black": require("../Patch/BigShoulders-Black.ttf"),

  // --- 3. Inter Fonts (Primary Brand Sans matching eatzy_frontend) ---
  "Inter-Thin": Inter_100Thin,
  "Inter-ExtraLight": Inter_200ExtraLight,
  "Inter-Light": Inter_300Light,
  "Inter-Regular": Inter_400Regular,
  "Inter-Medium": Inter_500Medium,
  "Inter-SemiBold": Inter_600SemiBold,
  "Inter-Bold": Inter_700Bold,
  "Inter-ExtraBold": Inter_800ExtraBold,
  "Inter-Black": Inter_900Black,

  // Direct aliases for "Inter"
  "Inter": Inter_400Regular,
  Inter_100Thin,
  Inter_200ExtraLight,
  Inter_300Light,
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  Inter_800ExtraBold,
  Inter_900Black,
};

// Backward compatibility alias
export const antonioFonts = eatzyFonts;

export const fontFamilies = {
  sans: "Inter-Regular",
  inter: "Inter-Regular",
  anton: "Antonio-Bold",
  antonio: "Antonio-Bold",
  bebas: "Antonio-Bold",
  oswald: "Antonio-Medium",
};

/**
 * Centralized hook to load Eatzy brand fonts (Inter + Antonio + BigShoulders).
 * Sub-apps call this in their root _layout.tsx.
 */
export function useEatzyFonts() {
  const [fontsLoaded, fontError] = useFonts(eatzyFonts);
  return { fontsLoaded, fontError };
}
