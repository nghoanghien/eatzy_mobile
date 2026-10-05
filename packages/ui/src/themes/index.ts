import { colors } from "../tokens/colors";

export const darkTheme = {
  background: "#0B0C0E",
  surface: "#14171D",
  card: "#1C2029",
  cardHover: "#242935",
  border: "#2A303D",
  text: "#F3F4F6",
  muted: "#8A94A6",
  primary: colors.primary,
  secondary: colors.secondary,
  warning: colors.warning,
  danger: colors.danger,
};

export const lightTheme = {
  background: "#F8FAFC",
  surface: "#FFFFFF",
  card: "#FFFFFF",
  cardHover: "#F1F5F9",
  border: "#E2E8F0",
  text: "#0F172A",
  muted: "#64748B",
  primary: colors.primary,
  secondary: colors.secondary,
  warning: colors.warning,
  danger: colors.danger,
};

export type AppTheme = typeof darkTheme;
