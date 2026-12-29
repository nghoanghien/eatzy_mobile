import { useCallback, useMemo } from "react";
import { keepPreviousData, useInfiniteQuery } from "@tanstack/react-query";
import { useKeepFresh, type PagedList } from "@repo/app-ui/kit";
import { useRestaurantSession } from "@/features/auth/hooks/useRestaurantSession";
import { restaurantSession } from "@/services/restaurant-api";
import type { Page } from "@/services/restaurant-api/contracts";
import { cancelled } from "@/services/restaurant-api/errors";

const SIZE = 20;

/**
 * A list of the store that is signed in, loaded page after page. `question` is what the rows depend on. Nothing of it is
 * kept on the phone, and an answer that comes after signing out is thrown away.
 */
export function useStoreList<T extends { id: number | string }>(
  key: string,
  question: unknown,
  load: (params: { page: number; size: number }, signal?: AbortSignal) => Promise<Page<T>>,
): PagedList<T> {
  const { epoch, status, user } = useRestaurantSession();
  const query = useInfiniteQuery({
    queryKey: ["auth-restaurant", epoch, user?.id, key, question],
    queryFn: async ({ pageParam, signal }) => {
      const page = await load({ page: pageParam, size: SIZE }, signal);
      if (restaurantSession.getSnapshot().epoch !== epoch) throw cancelled();
      return page;
    },
    initialPageParam: 1,
    getNextPageParam: ({ meta }) => (meta.page < meta.pages ? meta.page + 1 : undefined),
    // The old rows stay until the new ones are there
    placeholderData: keepPreviousData,
    enabled: status === "authenticated",
    retry: false,
    meta: { persist: false, skipGlobalError: true },
  });

  const { data, dataUpdatedAt, refetch, fetchNextPage, hasNextPage, isFetchingNextPage } = query;
  useKeepFresh({
    dataUpdatedAt,
    pageCount: data?.pages.length ?? 0,
    refetch,
    isEnabled: status === "authenticated",
  });
  const rows = useMemo(() => {
    // A row that moved to the next page while scrolling comes twice
    const seen = new Set<T["id"]>();
    return (data?.pages ?? []).flatMap((page) => page.result).filter(({ id }) => !seen.has(id) && !!seen.add(id));
  }, [data]);

  return {
    rows,
    total: data?.pages[0]?.meta.total ?? 0,
    isLoading: query.isPending,
    isError: query.isError && !data,
    isStale: query.isPlaceholderData,
    hasMore: hasNextPage,
    isLoadingMore: isFetchingNextPage,
    loadMore: useCallback(() => {
      if (hasNextPage && !isFetchingNextPage) void fetchNextPage();
    }, [fetchNextPage, hasNextPage, isFetchingNextPage]),
    refresh: refetch,
  };
}
