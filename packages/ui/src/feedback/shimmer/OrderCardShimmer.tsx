import React from "react";
import { View } from "react-native";
import { Skeleton } from "../Skeleton";
import { cn } from "../../tailwind";

export const OrderCardShimmer: React.FC<{ className?: string }> = ({ className }) => {
  return (
    <View className={cn("bg-dark-card rounded-2xl p-4 border border-dark-border mb-3", className)}>
      <View className="flex-row items-center justify-between mb-3">
        <View className="flex-row items-center gap-2.5">
          <Skeleton width={40} height={40} rounded="full" />
          <View className="gap-1">
            <Skeleton width={120} height={16} rounded="md" />
            <Skeleton width={80} height={12} rounded="md" />
          </View>
        </View>
        <Skeleton width={70} height={24} rounded="full" />
      </View>
      <Skeleton width="100%" height={1} rounded="sm" className="my-2" />
      <View className="flex-row justify-between items-center mt-2">
        <Skeleton width={100} height={14} rounded="md" />
        <Skeleton width={90} height={18} rounded="md" />
      </View>
    </View>
  );
};

export default OrderCardShimmer;
