import { useEffect, useState } from "react";
import { isLoaded, loadAsync } from "expo-font";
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

/**
 * Complete Eatzy Font Mapping:
 * - Antonio: 7 weights (Headlines, Numbers, Anton Brand). The files already contain the Big Shoulders
 *   glyphs the web patches in for Vietnamese (size-adjust 107.8%), plus Antonio's own kerning.
 * - Inter: 9 weights (Primary Brand Sans, matching eatzy_frontend)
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

const fontNames = Object.keys(eatzyFonts) as (keyof typeof eatzyFonts)[];

/**
 * Nạp từng font một. `useFonts` nạp tất cả song song, mà bảng font của React Native Android
 * (`ReactFontManager`) không an toàn khi nhiều luồng cùng ghi: mỗi lần mở app lại rớt ngẫu nhiên vài
 * font và chữ đậm hiện thành Roboto thường, dù vẫn báo "đã nạp xong".
 */
async function loadFontsInSequence() {
  for (const name of fontNames) {
    if (!isLoaded(name)) await loadAsync({ [name]: eatzyFonts[name] });
  }
}

/**
 * Centralized hook to load Eatzy brand fonts (Inter + Antonio).
 * Sub-apps call this in their root _layout.tsx.
 */
export function useEatzyFonts() {
  const [fontsLoaded, setFontsLoaded] = useState(() => fontNames.every((name) => isLoaded(name)));
  const [fontError, setFontError] = useState<Error | null>(null);

  useEffect(() => {
    let isMounted = true;
    loadFontsInSequence()
      .then(() => isMounted && setFontsLoaded(true))
      .catch((error: Error) => isMounted && setFontError(error));
    return () => {
      isMounted = false;
    };
  }, []);

  return { fontsLoaded, fontError };
}
