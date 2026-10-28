import { createRecipe } from "./createRecipe";

export const buttonRecipe = createRecipe({
  base: "inline-flex items-center justify-center font-medium rounded-full transition-colors",
  variants: {
    variant: {
      primary: "bg-primary text-white hover:opacity-90",
      secondary: "bg-secondary text-black hover:opacity-90",
      warning: "bg-warning text-white hover:opacity-90",
      danger: "bg-danger text-white hover:opacity-90",
      outline: "border border-gray-300 dark:border-dark-border text-gray-800 dark:text-gray-200",
      ghost: "bg-transparent text-gray-700 dark:text-gray-300",
      glass: "bg-white/10 backdrop-blur-md border border-white/20 text-white",
    },
    size: {
      sm: "text-xs px-3 py-1.5",
      md: "text-sm px-4 py-2.5",
      lg: "text-base px-6 py-3.5",
    },
  },
  defaultVariants: {
    variant: "primary",
    size: "md",
  },
});
