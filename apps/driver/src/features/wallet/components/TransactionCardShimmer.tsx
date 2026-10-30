import React from "react";
import { View } from "react-native";
import { MotiView, Skeleton } from "@repo/ui";

interface TransactionCardShimmerProps {
  cardCount?: number;
}

export default function TransactionCardShimmer({
  cardCount = 6,
}: TransactionCardShimmerProps) {
  return (
    <MotiView from={{ opacity: 0 }} animate={{ opacity: 1 }} className="gap-1.5">
      {Array.from({ length: cardCount }).map((_, idx) => (
        <View
          key={idx}
          className="bg-white p-4 rounded-3xl flex-row items-center justify-between border border-gray-100"
        >
          <View className="flex-row items-center gap-3 flex-1 pr-3">
            <Skeleton width={40} height={40} rounded="full" delay={idx * 45} />
            <View className="flex-1 gap-2">
              <Skeleton width="78%" height={14} rounded="md" delay={idx * 45} />
              <Skeleton width="48%" height={11} rounded="md" delay={idx * 45} />
            </View>
          </View>
          <View className="items-end gap-1.5">
            <Skeleton width={76} height={18} rounded="md" delay={idx * 45} />
          </View>
        </View>
      ))}
    </MotiView>
  );
}
