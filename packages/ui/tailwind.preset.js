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
        sans: ["System"],
        anton: ["Antonio-Bold"],
        bebas: ["Antonio-Bold"],
      },
      borderRadius: {
        capsule: "9999px",
        "2xl": "16px",
        "3xl": "24px",
        "4xl": "32px",
      },
    },
  },
};
