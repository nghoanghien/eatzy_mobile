import React, { useMemo } from "react";
import { Text, View } from "react-native";
import { MotiView, Search, Sparkles } from "@repo/ui";
import { EmptyState } from "@/components/ui/EmptyState";
import type { RestaurantWithMenu } from "../hooks/useSearch";
import { HighlightLine } from "./HighlightLine";
import MagazineFeed from "./MagazineFeed";

interface Props {
  results: RestaurantWithMenu[];
  searchQuery: string;
  isLoading?: boolean;
  filters?: { minPrice: number; maxPrice: number; sort: string; category: string | null };
  isLoadingMore?: boolean;
  hasMore?: boolean;
  onLoadMore?: () => void;
  totalResults?: number;
  onShowRecommendations?: () => void;
  onRefresh?: () => Promise<void>;
}

/** Client-side price filter + sort applied on top of the server page (same rules as web). */
function applyFilters(results: RestaurantWithMenu[], filters?: Props["filters"]) {
  return results
    .filter((item) => {
      if (filters && (filters.minPrice > 0 || filters.maxPrice < 500000)) {
        const min = filters.minPrice || 0;
        const max = filters.maxPrice || Infinity;
        const dishes = item.dishes || [];
        if (dishes.length === 0) return true;
        return dishes.some((d) => d.price >= min && d.price <= max);
      }
      return true;
    })
    .sort((a, b) => {
      switch (filters?.sort || "recommended") {
        case "rating":
          return (b.restaurant.rating || 0) - (a.restaurant.rating || 0);
        case "cheapest": {
          const minA = a.dishes?.length ? Math.min(...a.dishes.map((d) => d.price)) : 999999;
          const minB = b.dishes?.length ? Math.min(...b.dishes.map((d) => d.price)) : 999999;
          return minA - minB;
        }
        case "bestseller":
          return (b.restaurant.totalOrders || 0) - (a.restaurant.totalOrders || 0);
        case "nearest":
          return (a.distance || 999) - (b.distance || 999);
        default:
          return 0;
      }
    });
}

export default function SearchResults({
  results,
  searchQuery,
  isLoading = false,
  filters,
  isLoadingMore = false,
  hasMore = false,
  onLoadMore,
  totalResults,
  onShowRecommendations,
  onRefresh,
}: Props) {
  const filtered = useMemo(() => applyFilters(results, filters), [results, filters]);
  const displayCount = totalResults || filtered.length;

  return (
    <MagazineFeed
      results={filtered}
      isLoading={isLoading}
      hasMore={hasMore}
      isLoadingMore={isLoadingMore}
      onLoadMore={onLoadMore}
      onRefresh={onRefresh}
      refreshTexts={{
        pullText: "Pull to update results",
        releaseText: "Release to search again",
        refreshingText: "Searching...",
      }}
      totalResults={displayCount}
      topSpace={112}
      endMessage={`Showing all ${displayCount} results`}
      header={
        <MotiView from={{ opacity: 0, translateY: 20 }} animate={{ opacity: 1, translateY: 0 }} transition={{ delay: 400 }} className="mb-12">
          <View className="flex-row items-center gap-4 mb-4">
            <View className="w-12 h-1 bg-black" />
            <Text className="text-[10px] font-anton font-bold text-amber-600 uppercase tracking-[4px]">Dispatch Selection</Text>
          </View>
          <Text className="text-5xl font-anton font-bold text-black mb-4 uppercase tracking-tighter leading-[48px]">
            CURATED{"\n"}DISCOVERIES
          </Text>
          <HighlightLine
            before={isLoading ? "Locating matches for" : "Found"}
            highlight={isLoading ? undefined : String(displayCount)}
            after={isLoading ? undefined : "venues matching"}
            quote={`"${searchQuery}"${isLoading ? "..." : ""}`}
          />
        </MotiView>
      }
      empty={
        <EmptyState
          icon={Search}
          title="No results found"
          description={`Sorry, we couldn't find any results matching "${searchQuery}". Try changing keywords or see recommendations for you.`}
          buttonText="View recommendations"
          buttonIcon={Sparkles}
          onButtonPress={onShowRecommendations}
        />
      }
    />
  );
}
