const plugin = require("tailwindcss/plugin");

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./app/**/*.{js,jsx,ts,tsx}",
    "./src/**/*.{js,jsx,ts,tsx}",
    "../../packages/ui/src/**/*.{js,jsx,ts,tsx}",
  ],
  presets: [
    require("nativewind/preset"),
    require("../../packages/ui/tailwind.preset.js"),
  ],
  theme: {
    extend: {},
  },
  plugins: [
    // NativeWind ignores compound selectors such as `.font-anton.font-bold`, so "which weight of Antonio" cannot
    // be answered in CSS. Weight classes keep their number here and `.font-anton` (declared last) only sets the
    // family: `installWebText()` picks the file from both.
    plugin(function ({ addUtilities }) {
      const weights = {
        thin: ["Inter-Thin", "100"],
        extralight: ["Inter-ExtraLight", "200"],
        light: ["Inter-Light", "300"],
        normal: ["Inter-Regular", "400"],
        medium: ["Inter-Medium", "500"],
        semibold: ["Inter-SemiBold", "600"],
        bold: ["Inter-Bold", "700"],
        extrabold: ["Inter-ExtraBold", "800"],
        black: ["Inter-Black", "900"],
      };
      const utilities = {};
      for (const [name, [fontFamily, fontWeight]] of Object.entries(weights)) {
        utilities[`.font-${name}`] = { fontFamily, fontWeight };
      }
      utilities[".font-anton"] = { fontFamily: "Antonio" };
      addUtilities(utilities);
    }),
  ],
};
