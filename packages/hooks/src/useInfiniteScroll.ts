import { useCallback, useRef } from 'react';

export interface UseInfiniteScrollOptions {
  hasMore: boolean;
  isLoadingMore: boolean;
  isLoading?: boolean;
  onLoadMore: () => void;
  enabled?: boolean;
}

export interface UseInfiniteScrollResult {
  handleEndReached: () => void;
  onEndReachedThreshold: number;
}

/**
 * Mobile-friendly infinite scroll hook for React Native FlatList / ScrollView.
 */
export function useInfiniteScroll({
  hasMore,
  isLoadingMore,
  isLoading = false,
  onLoadMore,
  enabled = true,
}: UseInfiniteScrollOptions): UseInfiniteScrollResult {
  const isFetchingRef = useRef(false);

  const handleEndReached = useCallback(() => {
    if (!enabled || !hasMore || isLoadingMore || isLoading || isFetchingRef.current) {
      return;
    }
    isFetchingRef.current = true;
    onLoadMore();
    setTimeout(() => {
      isFetchingRef.current = false;
    }, 500);
  }, [enabled, hasMore, isLoadingMore, isLoading, onLoadMore]);

  return {
    handleEndReached,
    onEndReachedThreshold: 0.3,
  };
}
