import React, { useEffect, useRef } from "react";
import { View, Animated, ViewStyle, DimensionValue } from "react-native";
import { cn } from "../tailwind";

export interface SkeletonProps {
  isLoading?: boolean;
  width?: DimensionValue;
  height?: DimensionValue;
  rounded?: "sm" | "md" | "lg" | "xl" | "2xl" | "3xl" | "full";
  className?: string;
  style?: ViewStyle;
  children?: React.ReactNode;
  delay?: number;
}

export const Skeleton: React.FC<SkeletonProps> = ({
  isLoading = true,
  width = "100%",
  height = 16,
  rounded = "md",
  className,
  style,
  children,
  delay = 0,
}) => {
  const opacity = useRef(new Animated.Value(0.3)).current;

  useEffect(() => {
    if (!isLoading) return;
    const animation = Animated.loop(
      Animated.sequence([
        Animated.delay(delay),
        Animated.timing(opacity, {
          toValue: 0.7,
          duration: 800,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 0.3,
          duration: 800,
          useNativeDriver: true,
        }),
      ])
    );
    animation.start();
    return () => animation.stop();
  }, [isLoading, delay, opacity]);

  if (!isLoading) {
    return <>{children}</>;
  }

  const roundedRadius: Record<string, number> = {
    sm: 4,
    md: 8,
    lg: 12,
    xl: 16,
    "2xl": 20,
    "3xl": 24,
    full: 9999,
  };

  return (
    <Animated.View
      style={[
        {
          width,
          height,
          borderRadius: roundedRadius[rounded] || 8,
          backgroundColor: "#272B33",
          opacity,
        },
        style,
      ]}
    />
  );
};

export interface SkeletonGroupProps {
  count?: number;
  isLoading?: boolean;
  spacing?: number;
  className?: string;
  children?: React.ReactNode;
  itemProps?: Partial<SkeletonProps>;
}

export const SkeletonGroup: React.FC<SkeletonGroupProps> = ({
  count = 3,
  isLoading = true,
  spacing = 10,
  className,
  children,
  itemProps = {},
}) => {
  if (!isLoading) return <>{children}</>;

  return (
    <View className={cn("gap-2.5", className)} style={{ gap: spacing }}>
      {Array.from({ length: count }, (_, index) => (
        <Skeleton key={index} delay={index * 120} {...itemProps} />
      ))}
    </View>
  );
};

export const SkeletonText: React.FC<{
  lines?: number;
  isLoading?: boolean;
  children?: React.ReactNode;
} & Partial<SkeletonProps>> = ({
  lines = 1,
  isLoading = true,
  children,
  ...props
}) => {
  if (lines === 1) {
    return (
      <Skeleton isLoading={isLoading} height={14} {...props}>
        {children}
      </Skeleton>
    );
  }
  return (
    <SkeletonGroup count={lines} isLoading={isLoading} itemProps={{ height: 14, ...props }}>
      {children}
    </SkeletonGroup>
  );
};

export const SkeletonCard: React.FC<{ isLoading?: boolean; children?: React.ReactNode } & Partial<SkeletonProps>> = ({
  isLoading = true,
  children,
  ...props
}) => (
  <Skeleton isLoading={isLoading} width="100%" height={120} rounded="2xl" {...props}>
    {children}
  </Skeleton>
);

export const SkeletonAvatar: React.FC<{
  size?: "sm" | "md" | "lg" | "xl";
  isLoading?: boolean;
  children?: React.ReactNode;
} & Partial<SkeletonProps>> = ({ size = "md", isLoading = true, children, ...props }) => {
  const sizes: Record<string, number> = { sm: 32, md: 44, lg: 56, xl: 72 };
  const s = sizes[size] || 44;
  return (
    <Skeleton isLoading={isLoading} width={s} height={s} rounded="full" {...props}>
      {children}
    </Skeleton>
  );
};

export const SkeletonButton: React.FC<{ isLoading?: boolean; children?: React.ReactNode } & Partial<SkeletonProps>> = ({
  isLoading = true,
  children,
  ...props
}) => (
  <Skeleton isLoading={isLoading} width={120} height={44} rounded="full" {...props}>
    {children}
  </Skeleton>
);

export default Skeleton;
