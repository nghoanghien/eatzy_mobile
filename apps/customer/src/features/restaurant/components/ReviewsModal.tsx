import React, { useMemo, useState } from "react";
import { FlatList, Pressable, RefreshControl, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { Restaurant, ReviewDisplayItem } from "@repo/types";
import { ArrowLeft, ImageWithFallback, MessageSquare, Search, Star, X, Store, Overlay } from "@repo/ui";
import { EmptyState } from "@/components/ui/EmptyState";
import { useRestaurantReviews } from "../hooks/useRestaurantReviews";

interface ReviewsModalProps {
  restaurant: Restaurant;
  isOpen: boolean;
  onClose: () => void;
}

const SORT_OPTIONS = [
  { value: "relevant", label: "Most Relevant" },
  { value: "recent", label: "Most Recent" },
  { value: "highest", label: "Highest Rated" },
  { value: "lowest", label: "Lowest Rated" },
];

function Stars({ value, size = 12 }: { value: number; size?: number }) {
  return (
    <View className="flex-row gap-0.5">
      {[1, 2, 3, 4, 5].map((i) => (
        <Star
          key={i}
          size={size}
          color={i <= Math.round(value) ? "#FACC15" : "#D1D5DB"}
          fill={i <= Math.round(value) ? "#FACC15" : "transparent"}
        />
      ))}
    </View>
  );
}

function ReviewCard({ review }: { review: ReviewDisplayItem }) {
  return (
    <View className="bg-white rounded-[28px] p-4 mb-3 border border-gray-100">
      <View className="flex-row items-center gap-3 mb-3">
        <View className="w-10 h-10 rounded-full overflow-hidden bg-gray-100">
          <ImageWithFallback src={review.authorAvatar} placeholderMode="avatar" containerClassName="w-full h-full" className="w-full h-full" contentFit="cover" />
        </View>
        <View className="flex-1 min-w-0">
          <Text numberOfLines={1} className="font-bold text-gray-900 text-sm">{review.authorName}</Text>
          <Text className="text-[11px] text-gray-400 font-medium">{review.date}</Text>
        </View>
        <Stars value={review.rating} />
      </View>
      {review.content ? <Text className="text-sm text-gray-600 leading-5">{review.content}</Text> : null}
      {review.reply ? (
        <View className="mt-3 bg-lime-50 rounded-2xl p-3 border border-lime-100 flex-row gap-2">
          <Store size={14} color="#65A30D" style={{ marginTop: 2 }} />
          <View className="flex-1">
            <Text className="text-[10px] font-black uppercase tracking-widest text-lime-700 mb-0.5">Restaurant reply</Text>
            <Text className="text-[13px] text-gray-600 leading-[18px]">{review.reply}</Text>
          </View>
        </View>
      ) : null}
    </View>
  );
}

/** Full-screen reviews browser: rating breakdown, text search, star filter, sort and the list. */
export const ReviewsModal = ({ restaurant, isOpen, onClose }: ReviewsModalProps) => {
  const insets = useSafeAreaInsets();
  const [searchQuery, setSearchQuery] = useState("");
  const [activeSearch, setActiveSearch] = useState("");
  const [sortBy, setSortBy] = useState("relevant");
  const [selectedRating, setSelectedRating] = useState<number | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const { reviews, isFetching, isError, error, refresh } = useRestaurantReviews(
    restaurant.name || null,
    { search: activeSearch, rating: selectedRating, sort: sortBy },
    { enabled: isOpen }
  );

  const rating = restaurant.averageRating || restaurant.rating || 0;
  const total = useMemo(() => {
    if (restaurant.reviewCount !== undefined) return restaurant.reviewCount;
    return (
      (restaurant.fiveStarCount || 0) +
      (restaurant.fourStarCount || 0) +
      (restaurant.threeStarCount || 0) +
      (restaurant.twoStarCount || 0) +
      (restaurant.oneStarCount || 0)
    );
  }, [restaurant]);

  const distribution = useMemo(() => {
    const counts: Record<number, number> = {
      5: restaurant.fiveStarCount || 0,
      4: restaurant.fourStarCount || 0,
      3: restaurant.threeStarCount || 0,
      2: restaurant.twoStarCount || 0,
      1: restaurant.oneStarCount || 0,
    };
    const base = total || 1;
    return [5, 4, 3, 2, 1].map((stars) => ({ stars, count: counts[stars], percentage: (counts[stars] / base) * 100 }));
  }, [restaurant, total]);

  const header = (
    <View>
      {/* Summary */}
      <View className="bg-white rounded-[32px] p-5 mb-4 flex-row items-center gap-5 border border-gray-100">
        <View className="items-center">
          <Text className="text-5xl font-anton text-[#1A1A1A]">{Number(rating).toFixed(1)}</Text>
          <Stars value={Number(rating)} size={14} />
          <Text className="text-[11px] text-gray-400 font-bold mt-1">{total} reviews</Text>
        </View>
        <View className="flex-1 gap-1.5">
          {distribution.map((d) => (
            <View key={d.stars} className="flex-row items-center gap-2">
              <Text className="text-[11px] font-bold text-gray-500 w-3">{d.stars}</Text>
              <View className="flex-1 h-2 rounded-full bg-gray-100 overflow-hidden">
                <View className="h-full rounded-full bg-amber-400" style={{ width: `${d.percentage}%` }} />
              </View>
              <Text className="text-[10px] text-gray-400 w-6 text-right">{d.count}</Text>
            </View>
          ))}
        </View>
      </View>

      {/* Search */}
      <View className="relative justify-center mb-3">
        <View className="absolute left-4 z-10">
          <Search size={18} color="#9CA3AF" />
        </View>
        <TextInput
          value={searchQuery}
          onChangeText={setSearchQuery}
          onSubmitEditing={() => setActiveSearch(searchQuery)}
          returnKeyType="search"
          placeholder="Search in reviews..."
          placeholderTextColor="#9CA3AF"
          className="h-12 pl-11 pr-4 rounded-2xl bg-white border border-gray-100 text-[#1A1A1A] font-medium"
        />
      </View>

      {/* Star filters */}
      <View className="flex-row gap-2 mb-3 flex-wrap">
        {[null, 5, 4, 3, 2, 1].map((s) => {
          const active = selectedRating === s;
          return (
            <Pressable
              key={String(s)}
              onPress={() => setSelectedRating(s)}
              className={`flex-row items-center gap-1 px-3 py-1.5 rounded-full border ${active ? "bg-[#1A1A1A] border-[#1A1A1A]" : "bg-white border-gray-200"}`}
            >
              {s ? <Star size={12} color={active ? "#FACC15" : "#9CA3AF"} fill={active ? "#FACC15" : "transparent"} /> : null}
              <Text className={`text-xs font-bold ${active ? "text-white" : "text-gray-500"}`}>{s ?? "All"}</Text>
            </Pressable>
          );
        })}
      </View>

      {/* Sort */}
      <View className="flex-row gap-2 mb-4 flex-wrap">
        {SORT_OPTIONS.map((o) => (
          <Pressable
            key={o.value}
            onPress={() => setSortBy(o.value)}
            className={`px-3 py-1.5 rounded-full ${sortBy === o.value ? "bg-primary" : "bg-gray-200/70"}`}
          >
            <Text className={`text-[11px] font-bold ${sortBy === o.value ? "text-[#154D1B]" : "text-gray-500"}`}>{o.label}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );

  return (
    <Overlay visible={isOpen} animationType="slide" onRequestClose={onClose}>
      <View className="flex-1 bg-[#F7F7F7]" style={{ paddingTop: insets.top }}>
        <View className="flex-row items-center gap-3 px-4 py-3 bg-[#F7F7F7]">
          <Pressable onPress={onClose} className="w-10 h-10 rounded-full bg-white items-center justify-center border border-gray-100 active:scale-90">
            <ArrowLeft size={20} color="#1A1A1A" />
          </Pressable>
          <View className="flex-1 min-w-0">
            <Text className="text-2xl font-anton font-bold uppercase text-[#1A1A1A]">Reviews</Text>
            <Text numberOfLines={1} className="text-xs font-medium text-gray-500">{restaurant.name}</Text>
          </View>
          <Pressable onPress={onClose} className="w-10 h-10 rounded-full bg-gray-100 items-center justify-center">
            <X size={20} color="#4B5563" />
          </Pressable>
        </View>

        <FlatList
          data={isFetching && reviews.length === 0 ? [] : reviews}
          keyExtractor={(r) => r.id}
          renderItem={({ item }) => <ReviewCard review={item} />}
          ListHeaderComponent={header}
          ListEmptyComponent={
            isFetching ? (
              <View className="gap-3">
                {[0, 1, 2].map((i) => (
                  <View key={i} className="h-28 rounded-[28px] bg-gray-200/60" />
                ))}
              </View>
            ) : (
              <EmptyState
                icon={MessageSquare}
                title={isError ? "Unable to load reviews" : "No reviews yet"}
                description={isError ? (error?.message ?? "Please try again later") : "Be the first to share your experience!"}
                className="py-10"
              />
            )
          }
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={async () => {
                setRefreshing(true);
                await refresh();
                setRefreshing(false);
              }}
              tintColor="#78C841"
            />
          }
          contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: insets.bottom + 24 }}
          showsVerticalScrollIndicator={false}
        />
      </View>
    </Overlay>
  );
};
