const plugin = require("tailwindcss/plugin");

const colors = {
  primary: "#78C841",
  secondary: "#B4E50D",
  warning: "#FF9B2F",
  danger: "#FB4141",
};

/** @type {import('tailwindcss').Config} */
module.exports = {
  theme: {
    extend: {
      colors: {
        primary: colors.primary,
        secondary: colors.secondary,
        warning: colors.warning,
        danger: colors.danger,
        dark: {
          DEFAULT: "#0B0C0E",
          surface: "#14171D",
          card: "#1C2029",
          cardHover: "#242935",
          border: "#2A303D",
          muted: "#8A94A6",
          text: "#F3F4F6",
        },
        eatzy: {
          lime: "#84CC16",
          green: "#78C841",
          gold: "#F59E0B",
          dark: "#0B0C0E",
          pill: "#1E232E",
        },
      },
      fontFamily: {
        // --- Inter Brand Fonts (Primary Sans matching eatzy_frontend) ---
        sans: ["Inter-Regular"],
        inter: ["Inter-Regular"],
        "inter-thin": ["Inter-Thin"],
        "inter-extralight": ["Inter-ExtraLight"],
        "inter-light": ["Inter-Light"],
        "inter-regular": ["Inter-Regular"],
        "inter-medium": ["Inter-Medium"],
        "inter-semibold": ["Inter-SemiBold"],
        "inter-bold": ["Inter-Bold"],
        "inter-extrabold": ["Inter-ExtraBold"],
        "inter-black": ["Inter-Black"],

        // --- Antonio Brand Fonts (Headlines, Numbers, Anton display) ---
        anton: ["Antonio-Bold"],
        antonio: ["Antonio-Bold"],
        "anton-thin": ["Antonio-Thin"],
        "anton-extralight": ["Antonio-ExtraLight"],
        "anton-light": ["Antonio-Light"],
        "anton-regular": ["Antonio-Regular"],
        "anton-medium": ["Antonio-Medium"],
        "anton-semibold": ["Antonio-SemiBold"],
        "anton-bold": ["Antonio-Bold"],

        // --- Big Shoulders (Vietnamese unicode patch) ---
        bigshoulders: ["BigShoulders-Bold"],
        "bigshoulders-regular": ["BigShoulders-Regular"],
        "bigshoulders-semibold": ["BigShoulders-SemiBold"],
        "bigshoulders-bold": ["BigShoulders-Bold"],
        "bigshoulders-extrabold": ["BigShoulders-ExtraBold"],
        "bigshoulders-black": ["BigShoulders-Black"],

        bebas: ["Antonio-Bold"],
        oswald: ["Antonio-Medium"],
      },
      borderRadius: {
        capsule: "9999px",
        "2xl": "16px",
        "3xl": "24px",
        "4xl": "32px",
      },
    },
  },
  plugins: [
    plugin(function ({ addUtilities }) {
      addUtilities({
        // Default weight classes map to authentic PostScript fonts with normal weight (prevents Android font synthesis fallback)
        ".font-thin": { fontFamily: "Inter-Thin", fontWeight: "normal" },
        ".font-extralight": { fontFamily: "Inter-ExtraLight", fontWeight: "normal" },
        ".font-light": { fontFamily: "Inter-Light", fontWeight: "normal" },
        ".font-normal": { fontFamily: "Inter-Regular", fontWeight: "normal" },
        ".font-medium": { fontFamily: "Inter-Medium", fontWeight: "normal" },
        ".font-semibold": { fontFamily: "Inter-SemiBold", fontWeight: "normal" },
        ".font-bold": { fontFamily: "Inter-Bold", fontWeight: "normal" },
        ".font-extrabold": { fontFamily: "Inter-ExtraBold", fontWeight: "normal" },
        ".font-black": { fontFamily: "Inter-Black", fontWeight: "normal" },

        // When paired with .font-anton / .font-antonio, weights switch cleanly to Antonio variants
        ".font-anton": { fontFamily: "Antonio-Bold", fontWeight: "normal" },
        ".font-antonio": { fontFamily: "Antonio-Bold", fontWeight: "normal" },
        ".font-anton.font-thin, .font-antonio.font-thin": { fontFamily: "Antonio-Thin", fontWeight: "normal" },
        ".font-anton.font-extralight, .font-antonio.font-extralight": { fontFamily: "Antonio-ExtraLight", fontWeight: "normal" },
        ".font-anton.font-light, .font-antonio.font-light": { fontFamily: "Antonio-Light", fontWeight: "normal" },
        ".font-anton.font-normal, .font-antonio.font-normal": { fontFamily: "Antonio-Regular", fontWeight: "normal" },
        ".font-anton.font-medium, .font-antonio.font-medium": { fontFamily: "Antonio-Medium", fontWeight: "normal" },
        ".font-anton.font-semibold, .font-antonio.font-semibold": { fontFamily: "Antonio-SemiBold", fontWeight: "normal" },
        ".font-anton.font-bold, .font-antonio.font-bold": { fontFamily: "Antonio-Bold", fontWeight: "normal" },
        ".font-anton.font-extrabold, .font-antonio.font-extrabold": { fontFamily: "Antonio-Bold", fontWeight: "normal" },
        ".font-anton.font-black, .font-antonio.font-black": { fontFamily: "Antonio-Bold", fontWeight: "normal" },

        // Tracking arbitrary percentage/em utilities converted to React Native point numbers
        ".tracking-\\[0\\.1em\\]": { letterSpacing: 1.4 },
        ".tracking-\\[0\\.15em\\]": { letterSpacing: 2.1 },
        ".tracking-\\[0\\.2em\\]": { letterSpacing: 2.8 },
        ".tracking-\\[0\\.25em\\]": { letterSpacing: 3.5 },
        ".tracking-\\[0\\.3em\\]": { letterSpacing: 4.2 },
        ".tracking-\\[0\\.4em\\]": { letterSpacing: 5.6 },
      });
    }),
  ],
};
