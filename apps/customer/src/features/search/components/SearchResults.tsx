import React, { useMemo } from "react";
import { MotiView, Search, Sparkles } from "@repo/ui";
import { EmptyState } from "@repo/app-ui";
import type { RestaurantWithMenu } from "../hooks/useSearch";
import { FeedHeading } from "./FeedHeading";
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

/** Client-side price filter applied on top of the server page (same rules as web). The server has sorted already. */
function applyFilters(results: RestaurantWithMenu[], filters?: Props["filters"]) {
  if (!filters || (filters.minPrice <= 0 && filters.maxPrice >= 500000)) return results;
  const min = filters.minPrice || 0;
  const max = filters.maxPrice || Infinity;
  return results.filter(({ dishes }) => !dishes?.length || dishes.some((d) => d.price >= min && d.price <= max));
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
          <FeedHeading kicker="Dispatch Selection" title={"Curated\nDiscoveries"}>
            <HighlightLine
              before={isLoading ? "Locating matches for" : "Found"}
              highlight={isLoading ? undefined : String(displayCount)}
              after={isLoading ? undefined : "venues matching"}
              quote={`"${searchQuery}"${isLoading ? "..." : ""}`}
            />
          </FeedHeading>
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
