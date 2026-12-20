import React from "react";
import { Text, View } from "react-native";
import Svg, { G, Path } from "react-native-svg";
import { ShimmerBox } from "@repo/app-ui";
import { Avatar, ago, dateOf } from "@repo/app-ui/kit";
import { ChefHat, ChevronRight, DottedText, LoadingSpinner, Pressable } from "@repo/ui";
import type { ReviewDto } from "@/services/restaurant-api/reviews";

const STAR =
  "M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.123 2.123 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.123 2.123 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.122 2.122 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.122 2.122 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.122 2.122 0 0 0 1.597-1.16z";

/** A single drawing: a list has five of them in every row. */
export function Stars({ rating, size = 12 }: { rating: number; size?: number }) {
  const step = size + 2;
  return (
    <View accessible accessibilityLabel={`${rating} of 5 stars`}>
      <Svg width={4 * step + size} height={size}>
        {[0, 1, 2, 3, 4].map((at) => {
          const color = at < rating ? "#78C841" : "#E5E7EB";
          return (
            <G key={at} x={at * step} scale={size / 24}>
              <Path d={STAR} fill={color} stroke={color} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
            </G>
          );
        })}
      </Svg>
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
    <View className="gap-2 px-2 pb-3.5 pt-3">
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
            <DottedText className="text-xs font-medium text-gray-500">Order #{order.id}</DottedText>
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
            <View>
              <Text className="text-xs font-bold leading-[15px] tracking-tight text-[#1A1A1A]">
                Response from the store
              </Text>
              {/* The server does not keep when it was answered: the day of the review, as customers see it */}
              <Text className="mt-0.5 text-[10px] font-medium leading-[15px] tracking-tight text-gray-400">
                {dateOf(createdAt)}
              </Text>
            </View>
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
          <DottedText className="text-[13px] font-bold tracking-tight text-lime-600" dotsClassName="border-lime-600">
            Write your response now
          </DottedText>
          <ChevronRight size={14} color="#65A30D" strokeWidth={3} />
        </Pressable>
      )}
    </View>
  );
});

export const ReviewShimmer = () => (
  <View className="gap-3 px-2 pb-3.5 pt-3">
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
