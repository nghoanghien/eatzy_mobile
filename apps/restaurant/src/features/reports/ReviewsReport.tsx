import React, { useState } from "react";
import { Text, View } from "react-native";
import { InnerScroll, ShimmerBox, useIsTablet } from "@repo/app-ui";
import { Avatar, Choice, dateOf, openPage, thousands, useSettled } from "@repo/app-ui/kit";
import { MotiView, Pressable, Reply, Star, ThumbsDown, ThumbsUp } from "@repo/ui";
import type { ReviewSummary } from "@/services/restaurant-api/reviews";
import { Panel, Row, Tile, useReportHeight } from "./ReportKit";

const BARS = [
  { stars: 5, key: "fiveStar", color: "#84CC16" },
  { stars: 4, key: "fourStar", color: "#A3E635" },
  { stars: 3, key: "threeStar", color: "#FACC15" },
  { stars: 2, key: "twoStar", color: "#FB923C" },
  { stars: 1, key: "oneStar", color: "#F87171" },
] as const;

const Yellow = ({ rating, size }: { rating: number; size: number }) => (
  <View className="flex-row gap-0.5">
    {[1, 2, 3, 4, 5].map((star) => {
      const color = star <= rating ? "#FACC15" : "#E5E7EB";
      return <Star key={star} size={size} color={color} fill={color} />;
    })}
  </View>
);

/** Of the reviews with other stars, until they are there. */
const ReviewShapes = () => (
  <View className="gap-2">
    {[0, 1, 2, 3].map((i) => (
      <View key={i} className="gap-3 rounded-[24px] bg-gray-200/40 p-4">
        <View className="flex-row items-center gap-2.5">
          <ShimmerBox className="h-9 w-9 rounded-[14px]" />
          <View className="flex-1 gap-1.5">
            <ShimmerBox className="h-3.5 w-28 rounded-md" />
            <ShimmerBox tone="gray100" className="h-3 w-16 rounded-md" />
          </View>
          <ShimmerBox tone="gray100" className="h-3 w-16 rounded-md" />
        </View>
        <ShimmerBox tone="gray100" className="h-4 w-4/5 rounded-md" />
      </View>
    ))}
  </View>
);

export function ReviewsReport({ data }: { data: ReviewSummary }) {
  const isTablet = useIsTablet();
  const height = useReportHeight();
  const [stars, setStars] = useState<number | null>(null);
  // The label and the shapes answer the tap, the reviews follow
  const { settled, isWaiting } = useSettled(stars);
  const { ratingDistribution: spread, totalReviews, averageRating, responseRate, averageResponseTime } = data;
  const good = spread.fiveStar + spread.fourStar;
  const bad = spread.oneStar + spread.twoStar;
  const goodShare = totalReviews > 0 ? (good / totalReviews) * 100 : 0;
  const recent = data.recentReviews.filter(({ rating }) => settled === null || rating === settled);

  const list = isWaiting ? (
    <ReviewShapes />
  ) : (
    <MotiView
      key={String(settled)}
      from={{ opacity: 0, translateY: 10 }}
      animate={{ opacity: 1, translateY: 0 }}
      transition={{ type: "timing", duration: 220 }}
      className="gap-2"
    >
      {recent.map((review) => (
        <View key={review.id} className="gap-2 rounded-[24px] bg-gray-200/40 p-4">
          <View className="flex-row items-center gap-2.5">
            <Avatar name={review.customerName} size={36} radius={14} />
            <View className="flex-1">
              <Text numberOfLines={1} className="text-sm font-bold tracking-tight text-[#1A1A1A]">
                {review.customerName}
              </Text>
              <Text className="text-xs font-medium text-gray-400">{dateOf(review.createdAt)}</Text>
            </View>
            <View className="items-end gap-1">
              <Yellow rating={review.rating} size={12} />
              <Text className="text-[11px] font-semibold text-gray-400">#{review.orderCode}</Text>
            </View>
          </View>
          {review.comment ? (
            <Text className="text-sm font-medium leading-[22px] text-[#1A1A1A]">“{review.comment}”</Text>
          ) : null}
          {review.dishNames.length > 0 ? (
            <View className="flex-row flex-wrap gap-1.5">
              {review.dishNames.map((name, i) => (
                <View key={`${name}-${i}`} className="rounded-full bg-lime-50 px-2.5 py-1">
                  <Text className="text-[11px] font-semibold text-lime-600">{name}</Text>
                </View>
              ))}
            </View>
          ) : null}
          {review.reply ? (
            <View className="gap-1 rounded-[20px] bg-white/80 p-3">
              <View className="flex-row items-center gap-1.5">
                <Reply size={14} color="#65A30D" />
                <Text className="text-xs font-bold text-[#1A1A1A]">Response from the store</Text>
              </View>
              <Text className="text-[13px] font-medium leading-5 text-gray-600">{review.reply}</Text>
            </View>
          ) : (
            <Pressable
              onPress={() => openPage("reviews")}
              hitSlop={8}
              accessibilityRole="button"
              className="flex-row items-center gap-1.5 self-start active:opacity-60"
            >
              <Reply size={14} color="#65A30D" />
              <Text className="text-xs font-bold text-lime-600">Reply to this review</Text>
            </Pressable>
          )}
        </View>
      ))}
      {recent.length === 0 ? (
        <Text className="py-6 text-center text-sm font-medium text-gray-400">No reviews found</Text>
      ) : null}
    </MotiView>
  );

  return (
    <View className={isTablet ? "flex-row gap-2" : "gap-2"} style={isTablet ? { height } : undefined}>
      <View className={isTablet ? "flex-1 gap-2" : "gap-2"}>
        <View className="items-center rounded-[32px] bg-[#1A1A1A] p-5">
          <Yellow rating={Math.round(averageRating)} size={20} />
          <Text className="mt-1 font-anton text-4xl font-black leading-[54px] text-lime-400">
            {averageRating.toFixed(1)}
          </Text>
          <Text className="text-xs font-medium text-gray-400">
            Average of {thousands(totalReviews)} {totalReviews === 1 ? "review" : "reviews"}
          </Text>
        </View>
        <Row>
          <Tile label="Response rate" value={`${responseRate.toFixed(0)}%`} />
          <Tile
            label="Response time"
            value={averageResponseTime == null ? "No data" : `${thousands(averageResponseTime)} min`}
          />
        </Row>
        <View className="gap-3 rounded-[32px] bg-gray-200/60 p-5">
          <View className="flex-row items-center gap-3">
            <ThumbsUp size={18} color="#22C55E" />
            <Text className="font-anton text-xl font-black leading-[30px] text-green-600">{good}</Text>
            <View className="h-2 flex-1 flex-row gap-0.5 overflow-hidden rounded-full bg-gray-100">
              <View style={{ flex: good }} className="bg-lime-500" />
              <View style={{ flex: bad }} className="bg-red-400" />
            </View>
            <Text className="font-anton text-xl font-black leading-[30px] text-red-500">{bad}</Text>
            <ThumbsDown size={18} color="#EF4444" />
          </View>
          <Text className="text-center text-xs font-medium text-gray-500">
            {goodShare.toFixed(0)}% positive reviews (4 to 5 stars)
          </Text>
        </View>
        <Panel title="Rating distribution" isTall={isTablet}>
          <View className={isTablet ? "grow justify-around" : "gap-4"}>
            {BARS.map(({ stars: n, key, color }, i) => {
              const amount = spread[key];
              const share = totalReviews > 0 ? (amount / totalReviews) * 100 : 0;
              return (
                <View key={n} className="flex-row items-center gap-3">
                  <View className="w-9 flex-row items-center gap-1">
                    <Text className="text-sm font-bold text-gray-700">{n}</Text>
                    <Star size={14} color="#FACC15" fill="#FACC15" />
                  </View>
                  <View className="h-3 flex-1 overflow-hidden rounded-full bg-gray-100">
                    <MotiView
                      from={{ width: "0%" }}
                      animate={{ width: `${share}%` }}
                      transition={{ type: "timing", duration: 800, delay: i * 100 }}
                      style={{ backgroundColor: color, height: "100%", borderRadius: 6 }}
                    />
                  </View>
                  <Text className="w-8 text-right text-sm font-semibold text-gray-600">{amount}</Text>
                  <Text className="w-10 text-right text-xs font-bold text-gray-400">{share.toFixed(0)}%</Text>
                </View>
              );
            })}
          </View>
        </Panel>
      </View>
      <View className={isTablet ? "flex-1" : ""}>
        <Panel
          title="Recent reviews"
          isTall={isTablet}
          aside={<Text className="text-xs font-semibold text-gray-400">{recent.length}</Text>}
        >
          <View className="flex-row flex-wrap gap-2">
            <Choice label="All" isOn={stars === null} onPress={() => setStars(null)} />
            {[5, 4, 3, 2, 1].map((n) => (
              <Choice
                key={n}
                label={`${n} ★`}
                isOn={stars === n}
                onPress={() => setStars((now) => (now === n ? null : n))}
              />
            ))}
          </View>
          {isTablet ? (
            // Down to the edge of the panel. Another list starts at its top
            <InnerScroll key={String(stars)} className="-mb-5 flex-1" contentContainerClassName="pb-5">
              {list}
            </InnerScroll>
          ) : (
            list
          )}
        </Panel>
      </View>
    </View>
  );
}
