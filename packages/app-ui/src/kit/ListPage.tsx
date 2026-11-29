import React, { useCallback, useRef, useState, type ReactElement, type ReactNode } from "react";
import { FlatList, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { EmptyState, PullToRefresh } from "..";
import { CircleCheck, MotiView, RefreshCw, SearchX, type LucideIcon } from "@repo/ui";
import type { Filters } from "./useFilters";
import { useNavOnScroll } from "./useNavOnScroll";
import { useReload } from "../hooks/useReload";
import { count } from "./format";
import { FilterSheet, type SortOptions } from "./FilterSheet";
import { PageHeader, useHeaderHeight, type HeaderAction } from "./PageHeader";
import { RowCardShimmer } from "./RowCard";

/** Room for the floating bar. */
export const NAV_SPACE = 116;

/** The rows that were loaded, and how to get more of them. */
export interface PagedList<T> {
  rows: T[];
  total: number;
  isLoading: boolean;
  isError: boolean;
  /** Still the rows of the previous question. */
  isStale?: boolean;
  hasMore: boolean;
  isLoadingMore: boolean;
  loadMore: () => void;
  refresh: () => Promise<unknown>;
}

interface ListPageProps<T extends { id: number | string }> {
  title: string;
  /** What is counted at the end: `24 stores`, from `store`. */
  noun: string;
  list: PagedList<T>;
  renderItem: (item: T) => ReactElement;
  search: string;
  onSearch: (text: string) => void;
  searchPlaceholder: string;
  filters: Filters;
  sort?: SortOptions;
  actions?: HeaderAction[];
  /** Above the first row, and scrolls with it. */
  header?: ReactNode;
  icon: LucideIcon;
  /** Lines with a rule in between, instead of cards. */
  isFlat?: boolean;
  /** Something on the page itself, above the rows, that leaves some of them out. */
  isNarrowed?: boolean;
  /** One row while the first ones are loading. */
  shimmer?: ReactElement;
}

/** The page of every list: search, filters, more rows on the way down, and a pull at the top to load it again. */
export function ListPage<T extends { id: number | string }>({
  title,
  noun,
  list,
  renderItem,
  search,
  onSearch,
  searchPlaceholder,
  filters,
  sort,
  actions,
  header,
  icon,
  isFlat,
  shimmer,
  isNarrowed: isNarrowedAbove,
}: ListPageProps<T>) {
  const insets = useSafeAreaInsets();
  const openFilters = useRef<(() => void) | null>(null);
  const onScroll = useNavOnScroll();
  const headerHeight = useHeaderHeight(filters.badges.length > 0);
  const isNarrowed = !!search || filters.badges.length > 0 || !!isNarrowedAbove;
  const [resetCount, setResetCount] = useState(0);
  const { isReloading, reload } = useReload(list.refresh);
  // The shapes of the rows stand in for them whenever other ones are on their way
  const isWaiting = list.isLoading || !!list.isStale || isReloading;

  const render = useCallback(({ item }: { item: T }) => renderItem(item), [renderItem]);

  return (
    <View className="flex-1 bg-[#F7F7F7]">
      <FlatList
        data={isWaiting ? [] : list.rows}
        renderItem={render}
        keyExtractor={(item) => String(item.id)}
        onScroll={onScroll}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        initialNumToRender={7}
        maxToRenderPerBatch={6}
        windowSize={9}
        onEndReached={list.loadMore}
        onEndReachedThreshold={0.8}
        ItemSeparatorComponent={isFlat ? Rule : Gap}
        ListHeaderComponent={header ? <View className="pb-4">{header}</View> : null}
        contentContainerStyle={{
          paddingTop: headerHeight,
          paddingHorizontal: 12,
          paddingBottom: NAV_SPACE + insets.bottom,
        }}
        ListEmptyComponent={
          isWaiting ? (
            <ListSkeleton count={isFlat ? 8 : 6} gap={isFlat ? "" : GAP}>
              {shimmer}
            </ListSkeleton>
          ) : list.isError ? (
            <EmptyState
              className="py-16"
              icon={RefreshCw}
              title="Could not load the data"
              description="Check your connection and try again."
              buttonText="Try again"
              onButtonPress={() => void list.refresh()}
            />
          ) : (
            <EmptyState
              className="py-16"
              icon={isNarrowed ? SearchX : icon}
              title={isNarrowed ? "No results found" : `No ${noun}s yet`}
              description={isNarrowed ? "Try other words or remove some filters." : "New ones will show up here."}
              buttonText={isNarrowed ? "Clear filters" : undefined}
              onButtonPress={() => {
                onSearch("");
                filters.reset();
                setResetCount((n) => n + 1);
              }}
            />
          )
        }
        ListFooterComponent={
          isWaiting || list.rows.length === 0 ? null : list.isLoadingMore ? (
            <View className={isFlat ? "" : "pt-2"}>
              <ListSkeleton count={2} gap={isFlat ? "" : GAP}>
                {shimmer}
              </ListSkeleton>
            </View>
          ) : (
            <View className="min-h-[88px] items-center justify-center">
              {list.hasMore ? null : <EndOfList text={count(list.total, noun)} />}
            </View>
          )
        }
        refreshControl={
          <PullToRefresh
            onRefresh={reload}
            pullText="Pull to refresh"
            releaseText="Release to refresh"
            refreshingText="Refreshing"
          />
        }
      />
      <PageHeader
        // The words that were typed go with the filters
        key={resetCount}
        title={title}
        search={{ value: search, onChange: onSearch, placeholder: searchPlaceholder }}
        filter={{ count: filters.badges.length, onPress: () => openFilters.current?.() }}
        actions={actions}
        badges={filters.badges.map(({ groupId, value, label }) => ({
          key: `${groupId}-${value}`,
          label,
          onRemove: () => filters.remove(groupId, value),
        }))}
        onReset={filters.reset}
      />
      <FilterSheet opener={openFilters} filters={filters} sort={sort} />
    </View>
  );
}

/** Between two cards. */
const GAP = "gap-2";
const Gap = () => <View className="h-2" />;
const Rule = () => <View className="mx-4 h-px bg-slate-200/70" />;

export function EndOfList({ text }: { text: string }) {
  const line = (colors: [string, string]) => (
    <LinearGradient colors={colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.line} />
  );
  return (
    <View className="flex-row items-center gap-4 pt-4 opacity-60">
      {line(["rgba(156,163,175,0)", "#9CA3AF"])}
      <View className="items-center gap-1">
        <CircleCheck size={16} color="#9CA3AF" />
        <Text className="text-xs font-bold text-gray-400">{text}</Text>
      </View>
      {line(["#9CA3AF", "rgba(156,163,175,0)"])}
    </View>
  );
}

interface ListSkeletonProps {
  count?: number;
  gap?: string;
  /** One row. */
  children?: ReactElement;
}

export function ListSkeleton({ count = 5, gap = GAP, children = <RowCardShimmer /> }: ListSkeletonProps) {
  return (
    <View className={gap}>
      {Array.from({ length: count }, (_, i) => (
        <MotiView
          key={i}
          from={{ opacity: 0, translateY: 10 }}
          animate={{ opacity: 1, translateY: 0 }}
          transition={{ type: "timing", duration: 400, delay: i * 50 }}
        >
          {children}
        </MotiView>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({ line: { width: 64, height: 1 } });
