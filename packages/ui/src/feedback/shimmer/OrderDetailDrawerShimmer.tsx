import React from "react";
import { View } from "react-native";
import { Skeleton } from "../Skeleton";
import { cn } from "../../tailwind";

export const OrderDetailDrawerShimmer: React.FC<{ className?: string }> = ({ className }) => {
  return (
    <View className={cn("bg-dark-surface p-5 rounded-t-3xl border-t border-dark-border gap-4", className)}>
      <View className="items-center mb-1">
        <Skeleton width={48} height={5} rounded="full" />
      </View>
      <View className="flex-row justify-between items-center">
        <Skeleton width={140} height={22} rounded="md" />
        <Skeleton width={80} height={28} rounded="full" />
      </View>
      <View className="bg-dark-card p-3.5 rounded-2xl border border-dark-border gap-2.5">
        <Skeleton width="50%" height={14} rounded="md" />
        <Skeleton width="80%" height={12} rounded="md" />
        <Skeleton width="40%" height={12} rounded="md" />
      </View>
      <View className="gap-3 mt-2">
        <Skeleton width="100%" height={50} rounded="xl" />
        <Skeleton width="100%" height={50} rounded="xl" />
      </View>
    </View>
  );
};

export const DriverOrderDetailDrawerShimmer = OrderDetailDrawerShimmer;
export default OrderDetailDrawerShimmer;
