import React from "react";
import { Text, View } from "react-native";
import { ShimmerBox } from "@repo/app-ui";
import { Avatar, ago } from "@repo/app-ui/kit";
import { ChefHat, ChevronRight, LoadingSpinner, Pressable, Star } from "@repo/ui";
import type { ReviewDto } from "@/services/restaurant-api/reviews";

export function Stars({ rating, size = 12 }: { rating: number; size?: number }) {
  return (
    <View className="flex-row gap-0.5" accessible accessibilityLabel={`${rating} of 5 stars`}>
      {[1, 2, 3, 4, 5].map((star) => {
        const color = star <= rating ? "#78C841" : "#E5E7EB";
        return <Star key={star} size={size} color={color} fill={color} />;
      })}
    </View>
  );
}

interface ReviewCardProps {
  review: ReviewDto;
  isOrderLoading: boolean;
  onOrder: (orderId: number) => void;
  onReply: (review: ReviewDto) => void;
}

/** What a customer said, and what the store answered. */
export const ReviewCard = React.memo(function ReviewCard({
  review,
  isOrderLoading,
  onOrder,
  onReply,
}: ReviewCardProps) {
  const { customer, order, rating, comment, reply, createdAt } = review;
  return (
    <View className="gap-2.5 px-2 pb-5 pt-4">
      <View className="flex-row items-center gap-3">
        <Avatar name={customer.name} size={40} />
        <View className="flex-1">
          <Text numberOfLines={1} className="text-sm font-bold tracking-tight text-[#1A1A1A]">
            {customer.name}
          </Text>
          <Pressable
            onPress={() => onOrder(order.id)}
            hitSlop={8}
            accessibilityRole="button"
            className="mt-0.5 flex-row items-center gap-1.5 self-start active:opacity-60"
          >
            <View className="border-b border-dotted border-gray-400">
              <Text className="text-xs font-medium text-gray-500">Order #{order.id}</Text>
            </View>
            {isOrderLoading ? <LoadingSpinner size={12} color="#65A30D" /> : null}
          </Pressable>
        </View>
      </View>
      <View className="flex-row items-center gap-2">
        <Stars rating={rating} />
        <Text className="text-xs text-gray-300">·</Text>
        <Text className="text-xs font-medium tracking-tight text-gray-400">{ago(createdAt)}</Text>
      </View>
      {comment ? (
        <Text className="text-[15px] font-medium leading-6 tracking-tight text-[#1A1A1A]">{comment}</Text>
      ) : (
        <Text className="text-sm font-medium italic text-gray-400">No comment</Text>
      )}
      {reply ? (
        <Pressable
          onPress={() => onReply(review)}
          accessibilityRole="button"
          accessibilityLabel="Edit your response"
          className="mt-1.5 gap-2 pl-2 active:opacity-70"
        >
          <View className="flex-row items-center gap-2.5">
            <View className="h-8 w-8 items-center justify-center rounded-full border border-gray-200/60 bg-gray-50">
              <ChefHat size={16} color="#6B7280" />
            </View>
            <Text className="text-xs font-bold tracking-tight text-[#1A1A1A]">Response from the store</Text>
          </View>
          <Text className="pl-[42px] text-sm font-medium leading-[22px] tracking-tight text-gray-600">{reply}</Text>
        </Pressable>
      ) : (
        <Pressable
          onPress={() => onReply(review)}
          hitSlop={8}
          accessibilityRole="button"
          className="flex-row items-center gap-1 self-end active:scale-95"
        >
          <View className="border-b-2 border-dotted border-lime-500/50">
            <Text className="text-[13px] font-bold tracking-tight text-lime-600">Write your response now</Text>
          </View>
          <ChevronRight size={14} color="#65A30D" strokeWidth={3} />
        </Pressable>
      )}
    </View>
  );
});

export const ReviewShimmer = () => (
  <View className="gap-3 px-2 pb-5 pt-4">
    <View className="flex-row items-center gap-3">
      <ShimmerBox className="h-10 w-10 rounded-2xl" />
      <View className="gap-2">
        <ShimmerBox className="h-4 w-32 rounded-md" />
        <ShimmerBox tone="gray100" className="h-3 w-20 rounded-md" />
      </View>
    </View>
    <ShimmerBox tone="gray100" className="h-3 w-36 rounded-md" />
    <ShimmerBox tone="gray100" className="h-4 w-full rounded-md" />
    <ShimmerBox tone="gray100" className="h-4 w-3/5 rounded-md" />
  </View>
);
