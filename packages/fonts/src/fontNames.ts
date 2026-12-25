/** All faces of the app, by the names that the styles use. */
export const fontNames = [
  "Antonio-Thin",
  "Antonio-ExtraLight",
  "Antonio-Light",
  "Antonio-Regular",
  "Antonio-Medium",
  "Antonio-SemiBold",
  "Antonio-Bold",
  "Inter-Thin",
  "Inter-ExtraLight",
  "Inter-Light",
  "Inter-Regular",
  "Inter-Medium",
  "Inter-SemiBold",
  "Inter-Bold",
  "Inter-ExtraBold",
  "Inter-Black",
  "Inter-RegularItalic",
  "Inter-MediumItalic",
  "Inter-BoldItalic",
] as const;

export type FontName = (typeof fontNames)[number];
