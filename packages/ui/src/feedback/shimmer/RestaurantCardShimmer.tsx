import React from "react";
import { View } from "react-native";
import { Skeleton } from "../Skeleton";
import { cn } from "../../tailwind";

export const RestaurantCardShimmer: React.FC<{ className?: string }> = ({ className }) => {
  return (
    <View className={cn("bg-dark-card rounded-2xl p-3 border border-dark-border mb-3", className)}>
      <Skeleton width="100%" height={140} rounded="xl" />
      <View className="mt-3 flex-row items-center justify-between">
        <Skeleton width="60%" height={18} rounded="md" />
        <Skeleton width="20%" height={16} rounded="full" />
      </View>
      <View className="mt-2 flex-row items-center gap-2">
        <Skeleton width="30%" height={12} rounded="md" />
        <Skeleton width="25%" height={12} rounded="md" />
        <Skeleton width="20%" height={12} rounded="md" />
      </View>
    </View>
  );
};

export default RestaurantCardShimmer;
