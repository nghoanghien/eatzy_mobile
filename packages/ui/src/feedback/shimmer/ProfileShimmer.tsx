import React from "react";
import { View } from "react-native";
import { Skeleton, SkeletonAvatar } from "../Skeleton";
import { cn } from "../../tailwind";

export const ProfileShimmer: React.FC<{ className?: string }> = ({ className }) => {
  return (
    <View className={cn("bg-dark-card p-5 rounded-3xl border border-dark-border items-center gap-3", className)}>
      <SkeletonAvatar size="xl" />
      <Skeleton width={160} height={20} rounded="md" />
      <Skeleton width={120} height={14} rounded="md" />
      <View className="flex-row w-full justify-around mt-3 pt-3 border-t border-dark-border">
        <View className="items-center gap-1">
          <Skeleton width={40} height={18} rounded="md" />
          <Skeleton width={60} height={12} rounded="md" />
        </View>
        <View className="items-center gap-1">
          <Skeleton width={40} height={18} rounded="md" />
          <Skeleton width={60} height={12} rounded="md" />
        </View>
      </View>
    </View>
  );
};

export const RecentOrderCardShimmer: React.FC<{ className?: string }> = ({ className }) => {
  return (
    <View className={cn("bg-dark-card p-3 rounded-2xl border border-dark-border flex-row items-center justify-between mb-2", className)}>
      <View className="flex-row items-center gap-3">
        <Skeleton width={44} height={44} rounded="xl" />
        <View className="gap-1">
          <Skeleton width={110} height={15} rounded="md" />
          <Skeleton width={70} height={12} rounded="md" />
        </View>
      </View>
      <Skeleton width={60} height={18} rounded="md" />
    </View>
  );
};

export const DataTableRowShimmer: React.FC<{ className?: string }> = ({ className }) => {
  return (
    <View className={cn("flex-row items-center justify-between py-3.5 px-3 border-b border-dark-border", className)}>
      <Skeleton width="25%" height={14} rounded="md" />
      <Skeleton width="20%" height={14} rounded="md" />
      <Skeleton width="25%" height={14} rounded="md" />
      <Skeleton width="18%" height={22} rounded="full" />
    </View>
  );
};
