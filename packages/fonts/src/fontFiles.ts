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
  Inter_400Regular_Italic,
  Inter_500Medium_Italic,
  Inter_700Bold_Italic,
} from "@expo-google-fonts/inter";

import type { FontName } from "./fontNames";

/**
 * Complete Eatzy Font Mapping:
 * - Antonio: 7 weights (Headlines, Numbers, Anton Brand). The files already contain the Big Shoulders
 *   glyphs the web patches in for Vietnamese (size-adjust 107.8%), plus Antonio's own kerning.
 * - Inter: 9 weights (Primary Brand Sans, matching eatzy_frontend)
 */
export const fontFiles: Partial<Record<FontName, number>> = {
  // --- 1. Antonio Fonts (Brand Display & Numbers) ---
  "Antonio-Thin": require("../Antonio/Antonio-Thin.ttf"),
  "Antonio-ExtraLight": require("../Antonio/Antonio-ExtraLight.ttf"),
  "Antonio-Light": require("../Antonio/Antonio-Light.ttf"),
  "Antonio-Regular": require("../Antonio/Antonio-Regular.ttf"),
  "Antonio-Medium": require("../Antonio/Antonio-Medium.ttf"),
  "Antonio-SemiBold": require("../Antonio/Antonio-SemiBold.ttf"),
  "Antonio-Bold": require("../Antonio/Antonio-Bold.ttf"),

  // --- 2. Inter Fonts (Primary Brand Sans matching eatzy_frontend) ---
  "Inter-Thin": Inter_100Thin,
  "Inter-ExtraLight": Inter_200ExtraLight,
  "Inter-Light": Inter_300Light,
  "Inter-Regular": Inter_400Regular,
  "Inter-Medium": Inter_500Medium,
  "Inter-SemiBold": Inter_600SemiBold,
  "Inter-Bold": Inter_700Bold,
  "Inter-ExtraBold": Inter_800ExtraBold,
  "Inter-Black": Inter_900Black,
  "Inter-RegularItalic": Inter_400Regular_Italic,
  "Inter-MediumItalic": Inter_500Medium_Italic,
  "Inter-BoldItalic": Inter_700Bold_Italic,
};
