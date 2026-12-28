import React, { useCallback, useEffect, useRef, useState, type ReactElement, type ReactNode } from "react";
import { FlatList, ScrollView, StyleSheet, Text, View, type LayoutChangeEvent } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { EmptyState, PullToRefresh, useColumns, useIsTablet, usePageSide, usePageWidth, useShapes, useSide } from "..";
import { CircleCheck, MotiView, RefreshCw, SearchX, type LucideIcon } from "@repo/ui";
import type { Filters } from "./useFilters";
import { useNavOnScroll } from "./useNavOnScroll";
import { useReload } from "../hooks/useReload";
import { count } from "./format";
import { FilterSheet, type SortOptions } from "./FilterSheet";
import { PageHeader, useHeaderHeight, type HeaderAction } from "./PageHeader";
import { RowCardShimmer } from "./RowCard";
import {
  TABLE_HEAD,
  TableEnd,
  TableHead,
  TableRow,
  TableRule,
  TableShimmer,
  TableTop,
  useFreshRows,
  useTableColumns,
  type TableOptions,
} from "./Table";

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
  /** How many of them. Else enough to fill the screen. */
  shimmerCount?: number;
  /** How narrow a card may be when a tablet puts several next to each other. */
  cardWidth?: number;
  /** On a tablet, instead of cards or lines. */
  table?: TableOptions<T>;
  /** In front of the buttons in the header of a tablet. */
  aside?: ReactNode;
  /** On a tablet: beside the rows and always in sight, with all that they are filtered by. */
  panel?: ReactNode;
}

/** How long the rows take to appear. */
const ROWS_MS = 400;

/**
 * Loads further rows until they fill the page. The list itself asks for them only on reaching its end, and a page that
 * has room left, as on a tablet, cannot be scrolled to it.
 */
function useFilledPage(
  { rows, hasMore, isLoadingMore, loadMore }: PagedList<unknown>,
  isWaiting: boolean,
  width: number,
) {
  const room = useRef(0);
  const filled = useRef(0);
  const askedAt = useRef(0);
  const amount = rows.length;
  useEffect(() => {
    // The next rows answer another question
    if (isWaiting) askedAt.current = 0;
    if (isWaiting || !hasMore || isLoadingMore || amount === 0) return;
    const timer = setTimeout(() => {
      // Once for the same rows: without a connection it would ask again and again
      if (filled.current > room.current || askedAt.current === amount) return;
      askedAt.current = amount;
      loadMore();
    }, ROWS_MS);
    return () => clearTimeout(timer);
  }, [amount, hasMore, isLoadingMore, isWaiting, loadMore, width]);

  return {
    onLayout: (e: LayoutChangeEvent) => {
      room.current = e.nativeEvent.layout.height;
    },
    onContentSizeChange: (_width: number, height: number) => {
      filled.current = height;
    },
  };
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
  shimmerCount,
  isNarrowed: isNarrowedAbove,
  cardWidth = 320,
  table: tableOptions,
  aside,
  panel: panelOptions,
}: ListPageProps<T>) {
  const insets = useSafeAreaInsets();
  const isTablet = useIsTablet();
  const table = isTablet ? tableOptions : undefined;
  const panel = isTablet ? panelOptions : undefined;
  const tableColumns = useTableColumns(table?.columns);
  const pageWidth = usePageWidth();
  const panelWidth = panel ? Math.min(360, Math.round(pageWidth * 0.36)) : 0;
  const fitting = useColumns(cardWidth);
  const columns = isFlat || table ? 1 : fitting;
  const lineSide = usePageSide(FLAT_WIDTH);
  const free = useSide();
  const side = isFlat && !table && !panel ? lineSide : free;
  // Not `flex`: a card alone in the last row would become as wide as the page
  // Whole, or the last one of a row of shapes finds no room by a fraction and moves to the next row
  const width = Math.floor((pageWidth - 2 * side - (columns - 1) * GAP_SIZE) / columns);
  const openFilters = useRef<(() => void) | null>(null);
  const onScroll = useNavOnScroll();
  // In a panel they can be seen already
  const badges = panel ? [] : filters.badges;
  // Above the rows, unless something else stands there: then it scrolls with them
  const isHeadFixed = !!table && !header;
  const headerHeight = useHeaderHeight(badges.length > 0) + (isHeadFixed ? TABLE_HEAD - HEAD_OVERLAP : 0);
  const isNarrowed = !!search || filters.badges.length > 0 || !!isNarrowedAbove;
  const [resetCount, setResetCount] = useState(0);
  const { isReloading, reload } = useReload(list.refresh);
  // The shapes of the rows stand in for them whenever other ones are on their way
  const isWaiting = useShapes(list.isLoading || !!list.isStale || isReloading);

  const sizes = useFilledPage(list, isWaiting, width);
  const isFresh = useFreshRows(isWaiting);
  // The answer to another question starts at its top
  const rowsRef = useRef<FlatList<T>>(null);
  useEffect(() => {
    if (isWaiting) rowsRef.current?.scrollToOffset({ offset: 0, animated: false });
  }, [isWaiting]);
  const latest = useRef(table);
  latest.current = table;

  // How the columns are called apart from the others: a tablet that is turned has more of them
  const shown = tableColumns.map(({ id }) => id).join();
  const render = useCallback(
    ({ item, index }: { item: T; index: number }) =>
      latest.current ? (
        <TableRow {...latest.current} columns={tableColumns} item={item} index={index} isFresh={isFresh} />
      ) : columns > 1 ? (
        <View style={{ width }}>{renderItem(item)}</View>
      ) : (
        renderItem(item)
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [columns, isFresh, renderItem, shown, width],
  );
  const head = table ? <TableHead columns={tableColumns} actionCount={table.actionCount} sort={sort} /> : null;
  const hasRows = !isWaiting && list.rows.length > 0;
  const skeleton = {
    isInstant: isFlat,
    count: shimmerCount ?? (isFlat ? 6 : 6 * columns),
    gap: isFlat ? "" : GAP,
    width: columns > 1 ? width : undefined,
  };

  const page = (
    <View className="flex-1 bg-[#F7F7F7]">
      <FlatList
        // The number of columns of a list cannot change
        key={columns}
        ref={rowsRef}
        numColumns={columns}
        columnWrapperStyle={columns > 1 ? styles.row : undefined}
        data={isWaiting ? [] : list.rows}
        renderItem={render}
        keyExtractor={(item) => String(item.id)}
        {...sizes}
        onScroll={onScroll}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        // Rows, whatever the number of columns: as many as fill the page, for all of them are built in one go
        initialNumToRender={columns > 1 ? 5 : 7}
        maxToRenderPerBatch={6}
        windowSize={9}
        onEndReached={list.loadMore}
        // Lines keep the shapes of the next ones at their end, where they are meant to be seen
        onEndReachedThreshold={isFlat ? 0.25 : 0.8}
        ItemSeparatorComponent={table ? TableRule : isFlat ? Rule : Gap}
        ListHeaderComponent={
          <>
            {header ? <View className="pb-4">{header}</View> : null}
            {isHeadFixed ? null : head}
            {table && hasRows ? <TableTop /> : null}
          </>
        }
        contentContainerStyle={{
          paddingTop: headerHeight,
          paddingHorizontal: side,
          paddingBottom: NAV_SPACE + insets.bottom,
        }}
        ListEmptyComponent={
          isWaiting ? (
            table ? (
              <TableShimmer columns={tableColumns} actionCount={table.actionCount} count={10} />
            ) : (
              <ListSkeleton {...skeleton}>{shimmer}</ListSkeleton>
            )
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
          !hasRows ? null : list.isLoadingMore && table ? (
            <TableShimmer columns={tableColumns} actionCount={table.actionCount} count={2} isMore />
          ) : list.isLoadingMore || (isFlat && !table && list.hasMore) ? (
            <View className={isFlat ? "" : "pt-2"}>
              <ListSkeleton {...skeleton} count={columns > 1 ? columns : 2}>
                {shimmer}
              </ListSkeleton>
            </View>
          ) : (
            <>
              {table ? <TableEnd /> : null}
              <View className="min-h-[88px] items-center justify-center">
                {list.hasMore ? null : <EndOfList text={count(list.total, noun)} />}
              </View>
            </>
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
        title={panel ? undefined : title}
        search={{ value: search, onChange: onSearch, placeholder: searchPlaceholder }}
        filter={panel ? undefined : { count: badges.length, onPress: () => openFilters.current?.() }}
        actions={actions}
        aside={aside}
        below={isHeadFixed ? <View style={{ paddingHorizontal: side }}>{head}</View> : null}
        badges={badges.map(({ groupId, value, label }) => ({
          key: `${groupId}-${value}`,
          label,
          onRemove: () => filters.remove(groupId, value),
        }))}
        onReset={filters.reset}
      />
      {panel ? null : <FilterSheet opener={openFilters} filters={filters} sort={sort} />}
    </View>
  );
  if (!panel) return page;
  return (
    <View className="flex-1 flex-row bg-[#F7F7F7]">
      <ScrollView
        style={{ width: panelWidth, flexGrow: 0 }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          paddingTop: insets.top + 21,
          paddingLeft: Math.max(free, PANEL_SIDE),
          paddingRight: 4,
          paddingBottom: insets.bottom + 24,
        }}
      >
        <Text className="mb-4 px-1 font-anton text-[28px] font-bold uppercase leading-[38px] tracking-tight text-gray-900">
          {title}
        </Text>
        {panel}
      </ScrollView>
      {page}
    </View>
  );
}

/** Between two cards. */
const GAP = "gap-2";
const GAP_SIZE = 8;
/** The header above it leaves a space of its own. */
const HEAD_OVERLAP = 8;
/** At the left of the panel, at least. */
const PANEL_SIDE = 16;
/** Longer lines are hard to follow. */
const FLAT_WIDTH = 760;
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
  /** Of each, where several lie next to each other. */
  width?: number;
  /** There from the first frame, as the answer to a tap. Else one after the other. */
  isInstant?: boolean;
  /** One row. */
  children?: ReactElement;
}

export function ListSkeleton({
  count = 5,
  gap = GAP,
  width,
  isInstant,
  children = <RowCardShimmer />,
}: ListSkeletonProps) {
  return (
    <View className={`${width ? "flex-row flex-wrap" : ""} ${gap}`}>
      {Array.from({ length: count }, (_, i) =>
        isInstant ? (
          <View key={i} style={width ? { width } : undefined}>
            {children}
          </View>
        ) : (
          <MotiView
            key={i}
            from={{ opacity: 0, translateY: 10 }}
            animate={{ opacity: 1, translateY: 0 }}
            transition={{ type: "timing", duration: 400, delay: i * 50 }}
            style={width ? { width } : undefined}
          >
            {children}
          </MotiView>
        ),
      )}
    </View>
  );
}

const styles = StyleSheet.create({ line: { width: 64, height: 1 }, row: { gap: GAP_SIZE } });
