import React from "react";
import { View, ViewProps } from "react-native";
import { cn } from "./tailwind";

export interface CardProps extends ViewProps {
  className?: string;
  variant?: "default" | "elevated" | "outline";
}

export const Card: React.FC<CardProps> = ({
  children,
  className,
  style,
  variant = "default",
  ...props
}) => {
  return (
    <View
      className={cn(
        "bg-dark-card rounded-3xl p-4 border border-dark-border",
        variant === "elevated" && "shadow-xl",
        className
      )}
      style={style}
      {...props}
    >
      {children}
    </View>
  );
};

export default Card;
