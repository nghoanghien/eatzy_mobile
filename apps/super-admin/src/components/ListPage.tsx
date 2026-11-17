import React, { useCallback, useState, type ReactElement, type ReactNode } from "react";
import { FlatList, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { EmptyState, PullToRefresh, ShimmerBox } from "@repo/app-ui";
import { LoadingSpinner, MotiView, RefreshCw, SearchX, useOverlayState, type LucideIcon } from "@repo/ui";
import type { AdminList } from "@/hooks/useAdminList";
import type { Filters } from "@/hooks/useFilters";
import { useNavOnScroll } from "@/hooks/useNavOnScroll";
import { thousands } from "@/shared/format";
import { FilterSheet, type SortOptions } from "./FilterSheet";
import { PageHeader, useHeaderHeight, type HeaderAction } from "./PageHeader";

/** Room for the floating bar. */
export const NAV_SPACE = 116;

interface ListPageProps<T extends { id: number | string }> {
  title: string;
  /** What is counted under the title: `24 cửa hàng`. */
  noun: string;
  list: AdminList<T>;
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
}: ListPageProps<T>) {
  const insets = useSafeAreaInsets();
  const filterSheet = useOverlayState();
  const onScroll = useNavOnScroll();
  const headerHeight = useHeaderHeight(filters.badges.length > 0);
  const isNarrowed = !!search || filters.badges.length > 0;
  const [resetCount, setResetCount] = useState(0);

  const render = useCallback(({ item }: { item: T }) => renderItem(item), [renderItem]);

  return (
    <View className="flex-1 bg-[#F7F7F7]">
      <FlatList
        data={list.rows}
        renderItem={render}
        keyExtractor={(item) => String(item.id)}
        onScroll={onScroll}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        initialNumToRender={6}
        maxToRenderPerBatch={6}
        windowSize={9}
        onEndReached={list.loadMore}
        onEndReachedThreshold={0.8}
        ItemSeparatorComponent={Gap}
        ListHeaderComponent={header ? <View className="pb-4">{header}</View> : null}
        contentContainerStyle={{
          paddingTop: headerHeight,
          paddingHorizontal: 16,
          paddingBottom: NAV_SPACE + insets.bottom,
        }}
        style={list.isStale && styles.stale}
        ListEmptyComponent={
          list.isLoading ? (
            <ListSkeleton />
          ) : list.isError ? (
            <EmptyState
              className="py-16"
              icon={RefreshCw}
              title="Không tải được dữ liệu"
              description="Kiểm tra kết nối mạng rồi thử lại."
              buttonText="Thử lại"
              onButtonPress={() => void list.refresh()}
            />
          ) : (
            <EmptyState
              className="py-16"
              icon={isNarrowed ? SearchX : icon}
              title={isNarrowed ? "Không tìm thấy kết quả" : `Chưa có ${noun} nào`}
              description={isNarrowed ? "Thử từ khóa khác hoặc bỏ bớt bộ lọc." : "Dữ liệu mới sẽ hiện ở đây."}
              buttonText={isNarrowed ? "Bỏ bộ lọc" : undefined}
              onButtonPress={() => {
                onSearch("");
                filters.reset();
                setResetCount((n) => n + 1);
              }}
            />
          )
        }
        ListFooterComponent={
          list.rows.length === 0 ? null : (
            <View className="h-16 items-center justify-center">
              {list.isLoadingMore ? (
                <LoadingSpinner size={22} color="#78C841" />
              ) : list.hasMore ? null : (
                <Text className="text-xs font-semibold text-gray-400">Đã hết danh sách</Text>
              )}
            </View>
          )
        }
        refreshControl={
          <PullToRefresh
            onRefresh={list.refresh}
            pullText="Kéo để làm mới"
            releaseText="Thả để làm mới"
            refreshingText="Đang làm mới"
          />
        }
      />
      <PageHeader
        // The words that were typed go with the filters
        key={resetCount}
        title={title}
        note={list.isLoading ? "Đang tải..." : `${thousands(list.total)} ${noun}`}
        search={{ value: search, onChange: onSearch, placeholder: searchPlaceholder }}
        filter={{ count: filters.badges.length, onPress: () => filterSheet.setIsOpen(true) }}
        actions={actions}
        badges={filters.badges.map(({ groupId, value, label }) => ({
          key: `${groupId}-${value}`,
          label,
          onRemove: () => filters.remove(groupId, value),
        }))}
        onReset={filters.reset}
      />
      <FilterSheet state={filterSheet} filters={filters} sort={sort} />
    </View>
  );
}

const Gap = () => <View className="h-3" />;

export function ListSkeleton({ count = 5 }: { count?: number }) {
  return (
    <View className="gap-3">
      {Array.from({ length: count }, (_, i) => (
        <MotiView
          key={i}
          from={{ opacity: 0, translateY: 16 }}
          animate={{ opacity: 1, translateY: 0 }}
          transition={{ type: "timing", duration: 300, delay: i * 60 }}
          className="gap-4 rounded-[32px] bg-white p-4"
        >
          <View className="flex-row items-center gap-3">
            <ShimmerBox tone="gray100" className="h-[52px] w-[52px] rounded-[20px]" />
            <View className="flex-1 gap-2">
              <ShimmerBox tone="gray100" className="h-4 w-3/4 rounded-lg" />
              <ShimmerBox tone="gray100" className="h-3 w-1/2 rounded-lg" />
            </View>
          </View>
          <ShimmerBox tone="gray50" className="h-12 rounded-2xl" />
        </MotiView>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({ stale: { opacity: 0.55 } });
