import React from "react";
import { Text, TextProps } from "react-native";
import { cn } from "./tailwind";

export interface CodeProps extends TextProps {
  className?: string;
}

export const Code: React.FC<CodeProps> = ({ children, className, style, ...props }) => {
  return (
    <Text
      className={cn("font-mono bg-dark-border/40 text-lime-400 px-2 py-0.5 rounded text-xs", className)}
      style={style}
      {...props}
    >
      {children}
    </Text>
  );
};

export default Code;
