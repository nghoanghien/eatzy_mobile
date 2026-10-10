import React from "react";
import { View } from "react-native";
import { Skeleton } from "../Skeleton";
import { cn } from "../../tailwind";

export const OrderCardShimmer: React.FC<{
  className?: string;
  theme?: "light" | "dark";
}> = ({ className, theme = "light" }) => {
  const isLight = theme === "light";
  const skeletonColor = isLight ? "#E5E7EB" : "#272B33";

  return (
    <View
      className={cn(
        isLight
          ? "bg-white rounded-[36px] p-4 border border-gray-100 mb-3 mx-3 shadow-sm"
          : "bg-dark-card rounded-2xl p-4 border border-dark-border mb-3",
        className
      )}
    >
      <View className="flex-row items-center justify-between mb-3">
        <View className="flex-row items-center gap-2.5">
          <Skeleton
            width={40}
            height={40}
            rounded="2xl"
            style={{ backgroundColor: skeletonColor }}
          />
          <View className="gap-1.5">
            <Skeleton
              width={120}
              height={14}
              rounded="md"
              style={{ backgroundColor: skeletonColor }}
            />
            <Skeleton
              width={80}
              height={10}
              rounded="md"
              style={{ backgroundColor: skeletonColor }}
            />
          </View>
        </View>
        <Skeleton
          width={60}
          height={20}
          rounded="full"
          style={{ backgroundColor: skeletonColor }}
        />
      </View>
      <Skeleton
        width="100%"
        height={1}
        rounded="sm"
        className="my-2"
        style={{ backgroundColor: skeletonColor }}
      />
      <View className="flex-row justify-between items-center mt-2">
        <Skeleton
          width={100}
          height={14}
          rounded="md"
          style={{ backgroundColor: skeletonColor }}
        />
        <Skeleton
          width={80}
          height={20}
          rounded="md"
          style={{ backgroundColor: skeletonColor }}
        />
      </View>
    </View>
  );
};

export default OrderCardShimmer;
