
import { useInfiniteQuery, useQueryClient } from '@tanstack/react-query';
import { reviewApi, type ReviewDTO } from '@repo/api';
import { contains } from '@repo/api/filter';
import { drawnAvatar } from '@repo/lib';
import type { ReviewDisplayItem } from '@repo/types';
import { useMemo, useCallback } from 'react';

const PAGE_SIZE = 20;

// ======== Query Keys ========

export const restaurantReviewKeys = {
  all: ['restaurant-reviews'] as const,
  byTarget: (targetId: number) => [...restaurantReviewKeys.all, 'target', targetId] as const,
};

// ======== Type Conversion ========

/**
 * Convert ReviewDTO (backend) to ReviewDisplayItem (frontend)
 */
function toReviewDisplayItem(dto: ReviewDTO): ReviewDisplayItem {
  return {
    id: dto.id.toString(),
    authorName: dto.customer.name,
    authorAvatar: drawnAvatar(dto.customer.name),
    rating: dto.rating,
    date: new Date(dto.createdAt).toLocaleDateString('vi-VN', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    }),
    content: dto.comment,
    reply: dto.reply,
  };
}

// ======== Hooks ========

export interface UseRestaurantReviewsOptions {
  enabled?: boolean;
}

export interface UseRestaurantReviewsResult {
  /** The ones loaded so far. */
  reviews: ReviewDisplayItem[];
  /** How many there are at the server. */
  total: number;
  isLoading: boolean;
  /** The first page is on its way, not one further down. */
  isFetching: boolean;
  isFetchingMore: boolean;
  hasMore: boolean;
  loadMore: () => void;
  isError: boolean;
  error: Error | null;
  refetch: () => void;
  refresh: () => Promise<void>;
}

/**
 * Hook to fetch reviews for a restaurant with backend filtering and sorting
 */
export function useRestaurantReviews(
  restaurantId: number | null,
  params: {
    search?: string;
    rating?: number | null;
    sort?: string;
  } = {},
  options: UseRestaurantReviewsOptions = {}
): UseRestaurantReviewsResult {
  const queryClient = useQueryClient();
  const { enabled = true } = options;
  const { search, rating, sort } = params;
  const isValidId = restaurantId !== null && restaurantId > 0;

  // Map UI sort values to Spring Data sort format
  const getSortString = (uiSort?: string) => {
    switch (uiSort) {
      case 'recent': return 'createdAt,desc';
      case 'highest': return 'rating,desc';
      case 'lowest': return 'rating,asc';
      default: return 'createdAt,desc'; // Fallback to recent
    }
  };

  const query = useInfiniteQuery({
    queryKey: [...restaurantReviewKeys.byTarget(restaurantId ?? 0), search, rating, sort],
    queryFn: async ({ pageParam }) => {
      if (!isValidId) throw new Error('A restaurant is required to load reviews');

      // Build spring-filter string
      let filter = `reviewTarget:'restaurant' and targetId:${restaurantId}`;

      if (rating) {
        filter += ` and rating:${rating}`;
      }

      if (search && search.trim()) {
        // A review holds only the id of its writer, so names cannot be searched
        filter += ` and ${contains(["comment"], search)}`;
      }

      const response = await reviewApi.getAllReviews({
        filter,
        sort: getSortString(sort),
        page: pageParam,
        size: PAGE_SIZE,
      });

      if (response.statusCode !== 200) {
        throw new Error(response.message || 'Could not load reviews');
      }

      return response.data;
    },
    initialPageParam: 1,
    getNextPageParam: (last) => {
      const meta = last?.meta;
      return meta && meta.page < meta.pages ? meta.page + 1 : undefined;
    },
    enabled: enabled && isValidId,
    staleTime: 5 * 60 * 1000,
    placeholderData: (previousData) => previousData, // Keep data while fetching for smoother UX
  });

  const reviews = useMemo(() =>
    // A review written meanwhile moves the others down a page
    [...new Map(query.data?.pages.flatMap((page) => page?.result ?? []).map((dto) => [dto.id, dto])).values()].map(toReviewDisplayItem),
    [query.data]
  );

  const { fetchNextPage, hasNextPage, isFetchingNextPage } = query;
  const loadMore = useCallback(() => {
    if (hasNextPage && !isFetchingNextPage) void fetchNextPage();
  }, [fetchNextPage, hasNextPage, isFetchingNextPage]);

  return {
    reviews,
    total: query.data?.pages.at(-1)?.meta?.total ?? reviews.length,
    isLoading: query.isLoading,
    isFetching: query.isFetching && !isFetchingNextPage,
    isFetchingMore: isFetchingNextPage,
    hasMore: hasNextPage,
    loadMore,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
    refresh: useCallback(async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: restaurantReviewKeys.all }),
        new Promise((resolve) => setTimeout(resolve, 800)),
      ]);
    }, [queryClient]),
  };
}
