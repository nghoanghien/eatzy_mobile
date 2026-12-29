import { useCallback, useMemo } from "react";
import { keepPreviousData, useInfiniteQuery } from "@tanstack/react-query";
import type { IBackendRes, ResultPaginationDTO } from "@repo/types";
import { useKeepFresh } from "./useKeepFresh";

export interface ListParams {
  page: number;
  size: number;
  sort?: string;
  filter?: string;
  search?: string;
}

interface Options extends Omit<ListParams, "page"> {
  isEnabled?: boolean;
}

/**
 * A list of the backend, loaded page after page. Whether it is written to the phone's storage depends on the start of
 * the key, see `shouldDehydrateQuery`.
 */
export function usePagedList<T extends { id: number | string }>(
  key: string,
  load: (params: ListParams) => Promise<IBackendRes<ResultPaginationDTO<T[]>>>,
  { isEnabled = true, ...params }: Options,
) {
  const query = useInfiniteQuery({
    queryKey: [key, params],
    queryFn: async ({ pageParam }) => {
      const { data } = await load({ ...params, page: pageParam });
      return { rows: data?.result ?? [], meta: data?.meta };
    },
    initialPageParam: 1,
    getNextPageParam: ({ meta }) => (meta && meta.page < meta.pages ? meta.page + 1 : undefined),
    // The old rows stay until the new ones are there
    placeholderData: keepPreviousData,
    enabled: isEnabled,
  });

  const { data, dataUpdatedAt, refetch, fetchNextPage, hasNextPage, isFetchingNextPage } = query;
  useKeepFresh({ dataUpdatedAt, pageCount: data?.pages.length ?? 0, refetch, isEnabled });
  const rows = useMemo(() => {
    // A row that moved to the next page while scrolling comes twice
    const seen = new Set<T["id"]>();
    return (data?.pages ?? []).flatMap((page) => page.rows).filter(({ id }) => !seen.has(id) && !!seen.add(id));
  }, [data]);

  return {
    rows,
    total: data?.pages[0]?.meta?.total ?? 0,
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
