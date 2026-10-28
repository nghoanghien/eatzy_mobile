import React from "react";
import { View } from "react-native";
import { Skeleton } from "../Skeleton";
import { cn } from "../../tailwind";

export const TextShimmer: React.FC<{ lines?: number; height?: number; className?: string }> = ({
  lines = 1,
  height = 14,
  className,
}) => {
  return (
    <View className={cn("gap-1.5", className)}>
      {Array.from({ length: lines }).map((_, i) => (
        <Skeleton key={i} width={i === lines - 1 && lines > 1 ? "60%" : "100%"} height={height} rounded="md" />
      ))}
    </View>
  );
};

export const NavItemShimmer: React.FC<{ className?: string }> = ({ className }) => {
  return (
    <View className={cn("items-center gap-1 py-1", className)}>
      <Skeleton width={24} height={24} rounded="full" />
      <Skeleton width={36} height={10} rounded="sm" />
    </View>
  );
};

export const WalletTransactionsShimmer: React.FC<{ className?: string }> = ({ className }) => {
  return (
    <View className={cn("gap-2.5", className)}>
      {Array.from({ length: 4 }).map((_, i) => (
        <View key={i} className="bg-dark-card p-3 rounded-2xl border border-dark-border flex-row items-center justify-between">
          <View className="flex-row items-center gap-3">
            <Skeleton width={38} height={38} rounded="full" />
            <View className="gap-1">
              <Skeleton width={120} height={15} rounded="md" />
              <Skeleton width={80} height={11} rounded="md" />
            </View>
          </View>
          <Skeleton width={70} height={16} rounded="md" />
        </View>
      ))}
    </View>
  );
};
