import React from "react";
import { View } from "react-native";
import { Skeleton } from "../Skeleton";
import { cn } from "../../tailwind";

export const CartOverlayShimmer: React.FC<{ className?: string }> = ({ className }) => {
  return (
    <View className={cn("bg-dark-surface p-4 rounded-3xl border border-dark-border gap-3", className)}>
      <Skeleton width="40%" height={20} rounded="md" />
      <View className="gap-2.5">
        <Skeleton width="100%" height={60} rounded="xl" />
        <Skeleton width="100%" height={60} rounded="xl" />
      </View>
      <View className="flex-row justify-between pt-2 border-t border-dark-border">
        <Skeleton width="30%" height={16} rounded="md" />
        <Skeleton width="35%" height={18} rounded="md" />
      </View>
      <Skeleton width="100%" height={48} rounded="full" className="mt-2" />
    </View>
  );
};

export const CheckoutShimmer = CartOverlayShimmer;
export default CartOverlayShimmer;
