import React, { useCallback, useMemo, useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { ItemSheet, useIsTablet, useItemSheetHandle } from "@repo/app-ui";
import { ListPage, count, thousands, useFilters, useSettled, useShownRows, type FilterGroup } from "@repo/app-ui/kit";
import { MessageSquare, Pressable, Star } from "@repo/ui";
import { HistoryDetails } from "@/features/history/HistoryDetails";
import { useOrderDetails } from "@/features/orders/useOrderDetails";
import type { ReviewDto } from "@/services/restaurant-api/reviews";
import { ReplySheet } from "./ReplySheet";
import { ReviewCard, ReviewShimmer } from "./ReviewCard";
import { ReviewsPanel } from "./ReviewsPanel";
import { useRestaurantReviews } from "./useRestaurantReviews";

const FILTERS: FilterGroup[] = [
  {
    id: "reply",
    label: "Response",
    kind: "one",
    options: [
      { value: "waiting", label: "Without a response" },
      { value: "answered", label: "With a response" },
    ],
  },
];
/** How many the list shows at once. */
const STEP = 10;
const SORTS = [
  { value: "createdAt", label: "Time" },
  { value: "rating", label: "Rating" },
];

export function ReviewsPage() {
  const isTablet = useIsTablet();
  const { reviews, summary, query, reply, pending, isLoading, error, refresh } = useRestaurantReviews();
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("createdAt,desc");
  const [stars, setStars] = useState<number | null>(null);
  const filters = useFilters(FILTERS);
  const wantedReply = filters.values.reply?.[0];

  // The panel answers a tap at once, and so do the shapes of the list. The rows follow
  const question = useMemo(() => ({ search, sort, stars, wantedReply }), [search, sort, stars, wantedReply]);
  const { settled, isWaiting } = useSettled(question);
  // They are all in memory
  const found = useMemo(() => {
    const { search, sort, stars, wantedReply } = settled;
    const wanted = search.toLowerCase();
    const [field, direction] = sort.split(",");
    const sign = direction === "asc" ? 1 : -1;
    return reviews
      .filter(
        ({ rating, reply: answer, comment, customer, order }) =>
          (stars === null || rating === stars) &&
          (!wantedReply || (wantedReply === "answered") === !!answer) &&
          (!wanted || `${comment} ${customer.name} ${order.id}`.toLowerCase().includes(wanted)),
      )
      .sort(
        (a, b) =>
          sign * (field === "rating" ? a.rating - b.rating : 0) ||
          (field === "rating" ? -1 : sign) * (Date.parse(a.createdAt) - Date.parse(b.createdAt)),
      );
  }, [reviews, settled]);
  const { rows, ...more } = useShownRows(found, { question: settled, step: STEP, isIncomplete: query.hasNextPage });

  const { handle: writing, open } = useItemSheetHandle<ReviewDto>();
  const { handle: details, loadingId, openOrder } = useOrderDetails();
  const renderItem = useCallback(
    (review: ReviewDto) => (
      <ReviewCard
        review={review}
        isOrderLoading={loadingId === review.order.id}
        onOrder={(id) => void openOrder(id)}
        onReply={open}
      />
    ),
    // `openOrder` only sets state
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [loadingId, open],
  );

  const spread = summary.data?.ratingDistribution;
  const countOf: Record<number, number> = {
    5: spread?.fiveStar ?? 0,
    4: spread?.fourStar ?? 0,
    3: spread?.threeStar ?? 0,
    2: spread?.twoStar ?? 0,
    1: spread?.oneStar ?? 0,
  };
  // Only once every page is here: until then the number would be too low
  const unanswered = query.hasNextPage ? 0 : reviews.filter((review) => !review.reply).length;
  const total = summary.data?.totalReviews ?? reviews.length;

  const allFilters = {
    ...filters,
    reset: () => {
      filters.reset();
      setStars(null);
    },
  };
  const sorting = { fields: SORTS, value: sort, onChange: setSort };

  return (
    <>
      <ListPage
        title={isTablet ? "Reviews" : "Reviews & feedback"}
        noun="review"
        icon={MessageSquare}
        isFlat
        shimmer={<ReviewShimmer />}
        list={{
          rows,
          total: found.length,
          isLoading,
          isError: !!error && !query.data,
          isStale: isWaiting,
          ...more,
          refresh,
        }}
        renderItem={renderItem}
        search={search}
        onSearch={setSearch}
        searchPlaceholder="Search reviews"
        filters={allFilters}
        isNarrowed={stars !== null}
        sort={sorting}
        panel={
          <ReviewsPanel
            average={summary.data?.averageRating ?? 0}
            total={total}
            unanswered={unanswered}
            countOf={countOf}
            stars={stars}
            onStars={setStars}
            filters={allFilters}
            sort={sorting}
          />
        }
        header={
          isTablet ? null : (
            <View className="gap-3">
              <View className="flex-row items-center gap-3 px-1">
                <View
                  className="h-9 flex-row items-center gap-1.5 rounded-full bg-primary px-3.5"
                  style={styles.average}
                >
                  <Text className="font-anton text-base font-bold leading-[24px] text-[#1A1A1A]">
                    {(summary.data?.averageRating ?? 0).toFixed(1)}
                  </Text>
                  <Star size={16} color="#1A1A1A" fill="#1A1A1A" />
                </View>
                <Text className="flex-1 text-sm font-bold text-gray-900">
                  {count(total, "review")}
                  {unanswered > 0 ? (
                    <Text className="font-medium text-gray-400"> · {unanswered} without a response</Text>
                  ) : null}
                </Text>
              </View>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                className="-mx-3"
                contentContainerClassName="gap-2 px-3"
              >
                <StarChip label="All" amount={total} isOn={stars === null} onPress={() => setStars(null)} />
                {[5, 4, 3, 2, 1].map((n) => (
                  <StarChip
                    key={n}
                    label={String(n)}
                    hasStar
                    amount={countOf[n]!}
                    isOn={stars === n}
                    onPress={() => setStars((now) => (now === n ? null : n))}
                  />
                ))}
              </ScrollView>
            </View>
          )
        }
      />
      <ItemSheet handle={writing} first={rows[0]} delay={1500}>
        {(sheet) =>
          sheet.item ? <ReplySheet sheet={sheet} review={sheet.item} isSending={pending} onSend={reply} /> : null
        }
      </ItemSheet>
      <ItemSheet handle={details} first={null} delay={0}>
        {(sheet) => <HistoryDetails sheet={sheet} order={sheet.item} />}
      </ItemSheet>
    </>
  );
}

interface StarChipProps {
  label: string;
  amount: number;
  isOn: boolean;
  hasStar?: boolean;
  onPress: () => void;
}

function StarChip({ label, amount, isOn, hasStar, onPress }: StarChipProps) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={hasStar ? `${label} stars, ${amount}` : `All, ${amount}`}
      accessibilityState={{ selected: isOn }}
      className={`h-12 min-w-[64px] items-center justify-center rounded-2xl border-2 px-4 active:scale-95 ${
        isOn ? "border-primary bg-primary" : "border-gray-100 bg-white"
      }`}
    >
      <View className="flex-row items-center gap-1">
        <Text className={`text-xs font-bold leading-[16px] ${isOn ? "text-[#1A1A1A]" : "text-gray-500"}`}>{label}</Text>
        {hasStar ? (
          <Star size={10} color={isOn ? "#1A1A1A" : "#9CA3AF"} fill={isOn ? "#1A1A1A" : "transparent"} />
        ) : null}
      </View>
      <Text className={`text-[10px] font-semibold leading-[14px] ${isOn ? "text-[#1A1A1A]/70" : "text-gray-400"}`}>
        {thousands(amount)}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({ average: { boxShadow: "0 1px 2px rgba(0,0,0,0.05)" } });
