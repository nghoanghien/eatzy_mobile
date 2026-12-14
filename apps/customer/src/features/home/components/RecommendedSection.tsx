import React from "react";
import { Text } from "react-native";
import { MapPin, MotiView, Store } from "@repo/ui";
import { EmptyState } from "@repo/app-ui";
import { useDeliveryLocationStore } from "@/store/deliveryLocationStore";
import { useUIStore } from "@/store/uiStore";
import { FeedHeading } from "@/features/search/components/FeedHeading";
import { HighlightLine } from "@/features/search/components/HighlightLine";
import MagazineFeed from "@/features/search/components/MagazineFeed";
import type { RestaurantWithMenu } from "@/features/search/hooks/useSearch";

interface Props {
  isShown: boolean;
  results: RestaurantWithMenu[];
  onBackToHome?: () => void;
  isLoading?: boolean;
  hasNextPage?: boolean;
  onLoadMore?: () => void;
  isLoadingMore?: boolean;
  totalResults?: number;
  onRefresh?: () => Promise<void>;
}

function RecommendedSection({
  isShown,
  results,
  onBackToHome,
  isLoading = false,
  hasNextPage = false,
  onLoadMore,
  isLoadingMore = false,
  totalResults,
  onRefresh,
}: Props) {
  const address = useDeliveryLocationStore((s) => s.selectedLocation?.address) ?? "";
  const setLocationPickerOpen = useUIStore((s) => s.setLocationPickerOpen);
  const shortAddress = address
    .split(",")
    .map((s) => s.trim())
    .filter((s) => !/^\d{5}$/.test(s))
    .slice(0, 3)
    .join(", ");

  return (
    <MagazineFeed
      isShown={isShown}
      results={results}
      isLoading={isLoading}
      hasMore={hasNextPage}
      isLoadingMore={isLoadingMore}
      onLoadMore={onLoadMore}
      onRefresh={onRefresh}
      refreshTexts={{
        pullText: "Pull to refresh dishes",
        releaseText: "Release to refresh recommendations",
        refreshingText: "Finding new dishes...",
      }}
      totalResults={totalResults}
      onOverscrollTop={onBackToHome}
      endMessage="You've seen all recent recommendations"
      header={
        <MotiView
          from={{ opacity: 0, translateY: 20 }}
          animate={isShown ? { opacity: 1, translateY: 0 } : { opacity: 0, translateY: 20 }}
          transition={{ delay: 200 }}
          className="mb-12"
        >
          <FeedHeading kicker="Curated For You" title={"Dining\nRecommendations"}>
            <HighlightLine before="Elite selections" highlight="near your location" />
          </FeedHeading>
        </MotiView>
      }
      empty={
        <EmptyState
          icon={MapPin}
          title="No restaurants found"
          description={
            <>
              Sorry, we couldn&apos;t find any restaurants around your area at{" "}
              <Text className="text-gray-500 font-bold">&quot;{shortAddress}...&quot;</Text>
            </>
          }
          buttonText="Change delivery point"
          buttonIcon={Store}
          onButtonPress={() => setLocationPickerOpen(true)}
        />
      }
    />
  );
}

export default React.memo(RecommendedSection);
