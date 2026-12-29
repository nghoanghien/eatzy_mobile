import type {
  FlashListProps,
  ContentStyle,
  ListRenderItem,
  ListRenderItemInfo,
} from "@shopify/flash-list";
import type React from "react";

export type { ContentStyle, ListRenderItem, ListRenderItemInfo };

export interface ListEmptyStateProps {
  /**
   * Title shown when data is empty.
   */
  emptyTitle?: string;

  /**
   * Subtitle / description shown when data is empty.
   */
  emptyDescription?: string;

  /**
   * Custom icon element for empty state. Defaults to an Eatzy inbox icon.
   */
  emptyIcon?: React.ReactNode;

  /**
   * Action button config for empty state.
   */
  emptyAction?: {
    label: string;
    onPress: () => void;
  };
}

export interface ListProps<T>
  extends Omit<FlashListProps<T>, "keyExtractor" | "estimatedItemSize">,
    ListEmptyStateProps {
  /**
   * Strictly required stable key extractor function.
   * Required by Eatzy design system to ensure efficient recycling without layout bugs.
   */
  keyExtractor: (item: T, index: number) => string;

  /**
   * Approximate item size in pixels (height for vertical lists, width for horizontal).
   * Default is 80 if omitted, avoiding console warnings in FlashList v1.7.3.
   */
  estimatedItemSize?: number;

  /**
   * Initial loading state. When true, renders skeleton placeholders.
   */
  isLoading?: boolean;

  /**
   * Skeleton placeholder renderer for initial loading state.
   */
  renderSkeleton?: () => React.ReactElement;

  /**
   * Number of skeleton placeholder items to render when isLoading is true.
   * @default 4
   */
  skeletonCount?: number;

  /**
   * Bottom padding in pixels (e.g. for safe area or tab bar clearance).
   * Merged into contentContainerStyle.
   * @default 24 (or 0 for horizontal lists)
   */
  bottomSpacing?: number;

  /**
   * Additional Tailwind class for the container.
   */
  className?: string;
}

export interface InfiniteQueryResult<T> {
  data?: {
    pages: any[];
  } | T[];
  fetchNextPage?: () => Promise<unknown> | void;
  hasNextPage?: boolean;
  isFetchingNextPage?: boolean;
  isLoading?: boolean;
  isRefetching?: boolean;
  refetch?: () => Promise<unknown> | void;
  error?: Error | null;
}

export interface InfiniteListProps<T>
  extends Omit<ListProps<T>, "data" | "onEndReached"> {
  /**
   * Flattened list data items. Can be provided directly, or automatically derived from query.
   */
  data?: T[];

  /**
   * Optional full TanStack useInfiniteQuery result object.
   */
  query?: InfiniteQueryResult<T>;

  /**
   * Trigger function to load next page.
   */
  fetchNextPage?: () => Promise<unknown> | void;

  /**
   * Boolean indicating if more pages are available to fetch.
   */
  hasNextPage?: boolean;

  /**
   * Boolean indicating if next page is currently being fetched.
   */
  isFetchingNextPage?: boolean;

  /**
   * Refetch function for pull-to-refresh.
   */
  refetch?: () => Promise<unknown> | void;

  /**
   * Error object if fetching next page failed.
   */
  error?: Error | null;

  /**
   * Threshold for triggering onEndReached.
   * @default 0.3
   */
  onEndReachedThreshold?: number;

  /**
   * Cooldown in ms between onEndReached calls to prevent spamming.
   * @default 500
   */
  debounceThresholdMs?: number;

  /**
   * Custom label for error retry button.
   * @default "Try again"
   */
  retryLabel?: string;
}

export interface UseFlatPagesOptions<T, P = any> {
  /**
   * Extractor function to obtain array of T items from page P.
   */
  selectItems?: (page: P) => T[];

  /**
   * Extractor function to get unique key for deduplication.
   * Defaults to (item: any) => item?.id ?? item?.key.
   */
  keyExtractor?: (item: T) => string | number;
}
