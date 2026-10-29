import { useMemo } from "react";
import type { UseFlatPagesOptions } from "./types";

/**
 * useFlatPages
 *
 * Flattens pages from TanStack useInfiniteQuery into a single 1D array.
 * Features:
 * - Memoized with useMemo on data.pages reference.
 * - Deduplication via Set based on item.id or custom keyExtractor.
 * - Handles pages with .items, .data, .result, or raw array pages.
 */
export function useFlatPages<T, P = any>(
  data?: { pages: P[] } | null,
  options?: UseFlatPagesOptions<T, P>
): T[] {
  const selectItems = options?.selectItems;
  const keyExtractor = options?.keyExtractor ?? ((item: any) => item?.id ?? item?.key);

  return useMemo(() => {
    if (!data?.pages || !Array.isArray(data.pages)) {
      return [];
    }

    const seenKeys = new Set<string | number>();
    const flattened: T[] = [];

    for (const page of data.pages) {
      if (!page) continue;

      const items: T[] = selectItems
        ? selectItems(page)
        : Array.isArray(page)
        ? page
        : Array.isArray((page as any)?.items)
        ? (page as any).items
        : Array.isArray((page as any)?.data)
        ? (page as any).data
        : Array.isArray((page as any)?.result)
        ? (page as any).result
        : [];

      for (const item of items) {
        if (!item) continue;
        const key = keyExtractor(item);
        if (key !== undefined && key !== null) {
          if (seenKeys.has(key)) {
            continue;
          }
          seenKeys.add(key);
        }
        flattened.push(item);
      }
    }

    return flattened;
  }, [data?.pages, selectItems, keyExtractor]);
}
