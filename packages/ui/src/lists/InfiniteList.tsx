import React, { forwardRef, useCallback, useRef, useState } from "react";
import { View, Text, TouchableOpacity, RefreshControl, StyleSheet } from "react-native";
import { FlashList } from "@shopify/flash-list";
import { List } from "./List";
import { LoadingSpinner } from "../feedback/LoadingSpinner";
import { AlertCircle, RotateCcw } from "../icons";
import { useFlatPages } from "./useFlatPages";
import type { InfiniteListProps } from "./types";

function InfiniteListInner<T>(
  props: InfiniteListProps<T>,
  ref: React.ForwardedRef<FlashList<T>>
): React.ReactElement {
  const {
    query,
    data: directData,
    fetchNextPage: directFetchNextPage,
    hasNextPage: directHasNextPage,
    isFetchingNextPage: directIsFetchingNextPage,
    isLoading: directIsLoading,
    refetch: directRefetch,
    error: directError,
    onEndReachedThreshold = 0.3,
    debounceThresholdMs = 500,
    retryLabel = "Thử lại",
    ListFooterComponent,
    refreshControl: customRefreshControl,
    ...rest
  } = props;

  // Resolve data: either direct or flattened from query
  const queryData = query?.data;
  const queryPages =
    queryData && typeof queryData === "object" && "pages" in queryData && Array.isArray((queryData as any).pages)
      ? (queryData as { pages: any[] })
      : null;
  const flattenedFromQuery = useFlatPages<T>(queryPages);
  const data = directData ?? (queryPages ? flattenedFromQuery : (queryData as T[]) ?? []);

  // Resolve infinite query state flags
  const fetchNextPage = directFetchNextPage ?? query?.fetchNextPage;
  const hasNextPage = directHasNextPage ?? query?.hasNextPage ?? false;
  const isFetchingNextPage = directIsFetchingNextPage ?? query?.isFetchingNextPage ?? false;
  const isLoading = directIsLoading ?? query?.isLoading ?? false;
  const refetch = directRefetch ?? query?.refetch;
  const error = directError ?? query?.error ?? null;

  // Protected onEndReached logic
  const isCallingRef = useRef(false);
  const isFetchingNextPageRef = useRef(isFetchingNextPage);
  isFetchingNextPageRef.current = isFetchingNextPage;
  const hasNextPageRef = useRef(hasNextPage);
  hasNextPageRef.current = hasNextPage;

  const handleEndReached = useCallback(() => {
    if (
      !hasNextPageRef.current ||
      isFetchingNextPageRef.current ||
      isCallingRef.current ||
      isLoading ||
      !fetchNextPage
    ) {
      return;
    }

    isCallingRef.current = true;
    try {
      fetchNextPage();
    } finally {
      setTimeout(() => {
        isCallingRef.current = false;
      }, debounceThresholdMs);
    }
  }, [fetchNextPage, isLoading, debounceThresholdMs]);

  // Pull-to-refresh with user-triggered state (to avoid showing spinner on background refetches)
  const [isRefreshingByUser, setIsRefreshingByUser] = useState(false);

  const handleRefresh = useCallback(async () => {
    if (!refetch) return;
    setIsRefreshingByUser(true);
    try {
      await refetch();
    } catch {
      // Background retry handler captures errors
    } finally {
      setIsRefreshingByUser(false);
    }
  }, [refetch]);

  const resolvedRefreshControl =
    customRefreshControl ??
    (refetch ? (
      <RefreshControl
        refreshing={isRefreshingByUser}
        onRefresh={handleRefresh}
        tintColor="#84CC16"
        colors={["#84CC16"]}
      />
    ) : undefined);

  // Dynamic Footer (Loading Next Page / Error Retry / Custom Footer)
  const renderFooter = useCallback(() => {
    if (isFetchingNextPage) {
      return (
        <View style={styles.footerLoading}>
          <LoadingSpinner size={24} color="#84CC16" />
        </View>
      );
    }

    if (error && hasNextPage) {
      return (
        <View style={styles.footerErrorContainer}>
          <AlertCircle size={18} color="#F43F5E" />
          <Text style={styles.footerErrorText}>
            Không thể tải thêm dữ liệu. Vui lòng thử lại.
          </Text>
          <TouchableOpacity
            style={styles.retryButton}
            onPress={() => fetchNextPage?.()}
            activeOpacity={0.8}
          >
            <RotateCcw size={14} color="#84CC16" />
            <Text style={styles.retryButtonText}>{retryLabel}</Text>
          </TouchableOpacity>
        </View>
      );
    }

    if (ListFooterComponent) {
      return typeof ListFooterComponent === "function" ? (
        <ListFooterComponent />
      ) : (
        ListFooterComponent
      );
    }

    return null;
  }, [isFetchingNextPage, error, hasNextPage, fetchNextPage, retryLabel, ListFooterComponent]);

  return (
    <List<T>
      ref={ref}
      data={data}
      isLoading={isLoading}
      onEndReached={handleEndReached}
      onEndReachedThreshold={onEndReachedThreshold}
      ListFooterComponent={renderFooter}
      refreshControl={resolvedRefreshControl}
      {...rest}
    />
  );
}

export const InfiniteList = forwardRef(InfiniteListInner) as <T>(
  props: InfiniteListProps<T> & { ref?: React.ForwardedRef<FlashList<T>> }
) => React.ReactElement;

const styles = StyleSheet.create({
  footerLoading: {
    paddingVertical: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  footerErrorContainer: {
    paddingVertical: 14,
    paddingHorizontal: 16,
    marginHorizontal: 16,
    marginVertical: 8,
    backgroundColor: "rgba(244, 63, 94, 0.08)",
    borderWidth: 1,
    borderColor: "rgba(244, 63, 94, 0.25)",
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  footerErrorText: {
    color: "#F43F5E",
    fontSize: 12,
    fontWeight: "500",
    textAlign: "center",
  },
  retryButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: "#18181B",
    borderWidth: 1,
    borderColor: "#27272A",
    borderRadius: 9999,
  },
  retryButtonText: {
    color: "#84CC16",
    fontSize: 12,
    fontWeight: "700",
  },
});
