import { useEffect, useState } from "react";
import { isLoaded, loadAsync } from "expo-font";
import { fontFiles } from "./fontFiles";
import { fontNames } from "./fontNames";

export const fontFamilies = {
  sans: "Inter-Regular",
  inter: "Inter-Regular",
  anton: "Antonio-Bold",
  antonio: "Antonio-Bold",
  bebas: "Antonio-Bold",
  oswald: "Antonio-Medium",
};

/**
 * Nạp từng font một. `useFonts` nạp tất cả song song, mà bảng font của React Native Android
 * (`ReactFontManager`) không an toàn khi nhiều luồng cùng ghi: mỗi lần mở app lại rớt ngẫu nhiên vài
 * font và chữ đậm hiện thành Roboto thường, dù vẫn báo "đã nạp xong".
 */
async function loadFontsInSequence() {
  for (const name of fontNames) {
    const file = fontFiles[name];
    if (file !== undefined && !isLoaded(name)) await loadAsync({ [name]: file });
  }
}

const areAllLoaded = () => fontNames.every((name) => isLoaded(name));

/**
 * Centralized hook to load Eatzy brand fonts (Inter + Antonio).
 * Sub-apps call this in their root _layout.tsx.
 */
export function useEatzyFonts() {
  const [fontsLoaded, setFontsLoaded] = useState(areAllLoaded);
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
