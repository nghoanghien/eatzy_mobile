import React, { createContext, useContext, useState, ReactNode } from "react";
import { darkTheme, lightTheme, AppTheme } from "../themes";

export type ThemeName = "light" | "dark";

export interface ThemeContextValue {
  theme: ThemeName;
  colors: AppTheme;
  isDark: boolean;
  applyTheme: (name: ThemeName) => void;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export const ThemeProvider: React.FC<{ children: ReactNode; defaultTheme?: ThemeName }> = ({
  children,
  defaultTheme = "dark",
}) => {
  const [theme, setTheme] = useState<ThemeName>(defaultTheme);

  const applyTheme = (name: ThemeName) => {
    setTheme(name);
  };

  const toggleTheme = () => {
    setTheme((prev) => (prev === "dark" ? "light" : "dark"));
  };

  const colors = theme === "dark" ? darkTheme : lightTheme;

  return (
    <ThemeContext.Provider
      value={{
        theme,
        colors,
        isDark: theme === "dark",
        applyTheme,
        toggleTheme,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = (): ThemeContextValue => {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme must be used within ThemeProvider");
  return ctx;
};
