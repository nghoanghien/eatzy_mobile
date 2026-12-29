import React, { useCallback, useMemo, useRef, useState } from "react";
import {
  FlatList,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  EmptyState,
  ItemSheet,
  PullToRefresh,
  ShimmerBox,
  sileo,
  useColumns,
  useIsTablet,
  useItemSheetHandle,
  usePageWidth,
  useReload,
  useShapes,
  useSide,
} from "@repo/app-ui";
import { EndOfList, NAV_SPACE, PageHeader, count, useHeaderHeight, useNavOnScroll } from "@repo/app-ui/kit";
import {
  MotiView,
  Plus,
  Pressable,
  RefreshCw,
  SearchX,
  Settings2,
  UtensilsCrossed,
  useSwipeConfirmation,
} from "@repo/ui";
import { useStoreAccess } from "@/features/auth/hooks/useStoreAccess";
import { restaurantApi } from "@/services/restaurant-api";
import type { CategoryDto, DishDto } from "@/services/restaurant-api/menu";
import { tellFailure } from "@/shared/tell";
import { CategorySheet } from "./CategorySheet";
import { DISH_GAP, DISH_HEIGHT, DishRow, DishShimmer } from "./DishRow";
import { DishSheet } from "./DishSheet";
import { DishWindow } from "./DishWindow";
import { PortionsSheet } from "./PortionsSheet";
import { useRestaurantMenu } from "./useRestaurantMenu";

const TABS = 56;
const HEADING = 60;
const EMPTY = 84;

type Line =
  | { kind: "heading"; key: string; category: CategoryDto; amount: number }
  | { kind: "empty"; key: string }
  /** More than one where a tablet has room for them. */
  | { kind: "dish"; key: string; dishes: DishDto[] };

const HEIGHTS = { heading: HEADING, empty: EMPTY, dish: DISH_HEIGHT + DISH_GAP };
type DishItem = { id: number; dish?: DishDto };
/** The form of a dish that does not exist yet. */
const NEW: DishItem = { id: 0 };
const NO_CATEGORIES: CategoryDto[] = [];
const NO_LINES: Line[] = [];

export function MenuPage() {
  const insets = useSafeAreaInsets();
  const top = useHeaderHeight() + TABS;
  const isTablet = useIsTablet();
  const columns = useColumns(340);
  const side = useSide();
  const width = (usePageWidth() - 2 * side - (columns - 1) * DISH_GAP) / columns;
  const menu = useRestaurantMenu();
  const mayEdit = useStoreAccess().may("EDIT_MENU");
  const { confirm } = useSwipeConfirmation();
  const [search, setSearch] = useState("");
  const [active, setActive] = useState(0);
  const listRef = useRef<FlatList<Line>>(null);
  const categories = menu.query.data?.categories ?? NO_CATEGORIES;
  const hasCategories = categories.length > 0;
  const { handle: dishSheet, open } = useItemSheetHandle<DishItem>();
  const { handle: portionsSheet, open: openPortions } = useItemSheetHandle<DishDto>();
  const { handle: categorySheet, open: openCategories } = useItemSheetHandle<{ id: number }>();

  const dishes = menu.query.data?.dishes;
  const wanted = search.toLowerCase();

  const sections = useMemo(
    () =>
      categories
        .map((category) => ({
          category,
          dishes: (dishes ?? []).filter(
            (dish) =>
              dish.category?.id === category.id &&
              (!wanted || `${dish.name} ${dish.description}`.toLowerCase().includes(wanted)),
          ),
        }))
        .filter((section) => !wanted || section.dishes.length > 0),
    [categories, dishes, wanted],
  );

  // The heights are known ahead, so that a tab can jump to its section
  const { lines, tops, starts } = useMemo(() => {
    const lines: Line[] = [];
    const starts: number[] = [];
    for (const { category, dishes } of sections) {
      starts.push(lines.length);
      lines.push({ kind: "heading", key: `c${category.id}`, category, amount: dishes.length });
      if (dishes.length === 0) lines.push({ kind: "empty", key: `e${category.id}` });
      for (let i = 0; i < dishes.length; i += columns)
        lines.push({ kind: "dish", key: `d${dishes[i]!.id}`, dishes: dishes.slice(i, i + columns) });
    }
    let at = 0;
    const tops = lines.map(({ kind }) => {
      const top = at;
      at += HEIGHTS[kind];
      return top;
    });
    return { lines, tops, starts };
  }, [columns, sections]);

  const hideBar = useNavOnScroll();
  /** The section a tap leads to: the ones on the way there do not light up. */
  const goal = useRef<number | null>(null);
  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    hideBar(e);
    if (goal.current !== null) return;
    const y = e.nativeEvent.contentOffset.y + HEADING;
    let at = 0;
    starts.forEach((line, i) => {
      if ((tops[line] ?? 0) <= y) at = i;
    });
    if (at !== active) setActive(at);
  };
  const jump = (i: number) => {
    goal.current = i;
    setActive(i);
    listRef.current?.scrollToOffset({ offset: tops[starts[i] ?? 0] ?? 0, animated: true });
    setTimeout(() => {
      goal.current = null;
    }, 700);
  };

  const edit = useCallback(
    (dish: DishDto) => (mayEdit ? open({ id: dish.id, dish }) : openPortions(dish)),
    [mayEdit, open, openPortions],
  );
  const writeRef = useRef(menu.write);
  writeRef.current = menu.write;
  const askToRemove = useCallback(
    (dish: DishDto) =>
      confirm({
        title: "Delete this dish?",
        description: `“${dish.name}” will no longer be on your menu.`,
        confirmText: "Slide to delete",
        type: "danger",
        onConfirm: async () => {
          try {
            await writeRef.current(() => restaurantApi.menu.deleteDish(dish.id));
            sileo.success({ title: "Dish deleted", description: dish.name });
          } catch (error) {
            tellFailure("Could not delete the dish", error);
          }
        },
      }),
    [confirm],
  );
  const remove = mayEdit ? askToRemove : undefined;

  const renderItem = useCallback(
    ({ item }: { item: Line }) => {
      if (item.kind === "dish")
        return columns === 1 ? (
          <DishRow dish={item.dishes[0]!} onOpen={edit} onDelete={remove} />
        ) : (
          <View className="flex-row" style={styles.line}>
            {item.dishes.map((dish) => (
              <View key={dish.id} style={{ width }}>
                <DishRow dish={dish} onOpen={edit} onDelete={remove} />
              </View>
            ))}
          </View>
        );
      if (item.kind === "empty")
        return (
          <View
            className="items-center justify-center rounded-[28px] border border-dashed border-gray-200"
            style={styles.empty}
          >
            <Text className="text-[13px] font-medium text-gray-400">No dishes in this category yet</Text>
          </View>
        );
      return (
        <View className="flex-row items-center gap-3 px-1" style={styles.heading}>
          <Text
            numberOfLines={1}
            className="shrink font-anton text-xl font-bold uppercase leading-[28px] tracking-tight text-[#1A1A1A]"
          >
            {item.category.name}
          </Text>
          <View className="h-px min-w-[24px] flex-1 bg-gray-200" />
          <View className="rounded-xl border border-gray-200 bg-white px-3 py-1.5" style={styles.count}>
            <Text className="text-xs font-bold text-gray-400">{count(item.amount, "item")}</Text>
          </View>
        </View>
      );
    },
    [columns, edit, remove, width],
  );

  const { isReloading, reload: refresh } = useReload(async () => {
    try {
      await menu.refresh();
    } catch (error) {
      tellFailure("Could not refresh the menu", error);
    }
  });
  const isWaiting = useShapes(!dishes || isReloading);
  const isBroken = !!menu.error && !dishes;

  return (
    <View className="flex-1 bg-[#F7F7F7]">
      <FlatList
        ref={listRef}
        data={isWaiting ? NO_LINES : lines}
        renderItem={renderItem}
        keyExtractor={(line) => line.key}
        getItemLayout={(_, index) => ({
          index,
          length: HEIGHTS[lines[index]?.kind ?? "dish"],
          offset: top + (tops[index] ?? 0),
        })}
        onScroll={onScroll}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        initialNumToRender={6}
        windowSize={9}
        contentContainerStyle={{ paddingTop: top, paddingHorizontal: side, paddingBottom: NAV_SPACE + insets.bottom }}
        ListEmptyComponent={
          isBroken && !isReloading ? (
            <EmptyState
              className="py-16"
              icon={RefreshCw}
              title="Could not load the data"
              description="Check your connection and try again."
              buttonText="Try again"
              onButtonPress={() => void refresh()}
            />
          ) : isWaiting ? (
            <MenuShimmer columns={columns} width={width} />
          ) : wanted ? (
            <EmptyState className="py-16" icon={SearchX} title="No results found" description="Try other words." />
          ) : (
            <EmptyState
              className="py-16"
              icon={UtensilsCrossed}
              title="Your menu is empty"
              description={
                mayEdit ? "Start with a category, then put dishes in it." : "Your manager puts the dishes here."
              }
              buttonText={mayEdit ? "Add categories" : undefined}
              onButtonPress={() => openCategories(NEW)}
            />
          )
        }
        ListFooterComponent={
          lines.length > 0 && !isWaiting ? (
            <View className="min-h-[88px] items-center justify-center">
              <EndOfList text={count(dishes?.length ?? 0, "dish", "dishes")} />
            </View>
          ) : null
        }
        refreshControl={
          <PullToRefresh
            onRefresh={refresh}
            pullText="Pull to refresh"
            releaseText="Release to refresh"
            refreshingText="Refreshing"
          />
        }
      />
      <PageHeader
        title="Menu & stock"
        search={{ value: search, onChange: setSearch, placeholder: "Search dishes" }}
        actions={
          !mayEdit
            ? []
            : [
                { icon: Settings2, label: "Categories", onPress: () => openCategories(NEW) },
                {
                  icon: Plus,
                  label: "New dish",
                  isMain: true,
                  onPress: () =>
                    categories.length > 0
                      ? open(NEW)
                      : sileo.info({ title: "Add a category first", description: "Every dish belongs to one." }),
                },
              ]
        }
        below={
          <Categories
            items={sections.map(({ category, dishes }) => ({
              id: category.id,
              name: category.name,
              amount: dishes.length,
            }))}
            active={active}
            onOpen={jump}
          />
        }
      />
      <ItemSheet handle={portionsSheet} first={null} delay={0} isKeyed>
        {(sheet, key) => (sheet.item ? <PortionsSheet key={key} sheet={sheet} dish={sheet.item} menu={menu} /> : null)}
      </ItemSheet>
      <ItemSheet
        handle={dishSheet}
        first={mayEdit && hasCategories ? NEW : null}
        delay={2000}
        isKeyed
        isInstant={!isTablet}
        version={categories[0]?.id}
      >
        {(sheet, formKey) =>
          (sheet.isPrepared || sheet.isInUse) && sheet.item ? (
            isTablet ? (
              <DishWindow key={formKey} sheet={sheet} dish={sheet.item.dish} categories={categories} menu={menu} />
            ) : (
              <DishSheet formKey={formKey} sheet={sheet} dish={sheet.item.dish} categories={categories} menu={menu} />
            )
          ) : null
        }
      </ItemSheet>
      <ItemSheet
        handle={categorySheet}
        first={mayEdit && hasCategories ? NEW : null}
        delay={2800}
        isKeyed
        version={categories}
      >
        {(sheet, formKey) =>
          sheet.isPrepared || sheet.isInUse ? (
            <CategorySheet key={formKey} sheet={sheet} categories={categories} dishes={dishes ?? []} menu={menu} />
          ) : null
        }
      </ItemSheet>
    </View>
  );
}

/**
 * The menu while it loads. On a tablet a category with two lines of dishes, in the same lines as the real ones: left to
 * wrap by themselves, the last one of a line had no room by a fraction of a pixel, and a column stayed empty.
 */
function MenuShimmer({ columns, width }: { columns: number; width: number }) {
  if (columns === 1) return Array.from({ length: 6 }, (_, i) => <DishShimmer key={i} />);
  return (
    <>
      <View className="flex-row items-center gap-3 px-1" style={styles.heading}>
        <ShimmerBox className="h-5 w-28 rounded-md" />
        <View className="h-px flex-1 bg-gray-200" />
        <ShimmerBox tone="gray100" className="h-[30px] w-[68px] rounded-xl" />
      </View>
      {[0, 1].map((line) => (
        <View key={line} className="flex-row" style={styles.line}>
          {Array.from({ length: columns }, (_, i) => (
            <View key={i} style={{ width }}>
              <DishShimmer />
            </View>
          ))}
        </View>
      ))}
    </>
  );
}

interface CategoriesProps {
  items: { id: number; name: string; amount: number }[];
  active: number;
  onOpen: (index: number) => void;
}

/** The open one stays in sight while the page scrolls. */
function Categories({ items, active, onOpen }: CategoriesProps) {
  const side = useSide();
  const scroller = useRef<ScrollView>(null);
  const places = useRef<Record<number, number>>({});
  const shown = useRef(active);
  if (shown.current !== active) {
    shown.current = active;
    const x = places.current[active];
    if (x !== undefined)
      requestAnimationFrame(() => scroller.current?.scrollTo({ x: Math.max(0, x - 60), animated: true }));
  }
  return (
    <ScrollView
      ref={scroller}
      horizontal
      showsHorizontalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      style={styles.tabs}
      contentContainerClassName="items-center gap-2 pb-2"
      contentContainerStyle={{ paddingHorizontal: side }}
    >
      {items.map(({ id, name, amount }, i) => {
        const isOn = i === active;
        return (
          <Pressable
            key={id}
            onPress={() => onOpen(i)}
            onLayout={(e) => {
              places.current[i] = e.nativeEvent.layout.x;
            }}
            accessibilityRole="tab"
            accessibilityLabel={`${name}, ${amount}`}
            accessibilityState={{ selected: isOn }}
            className={`h-9 flex-row items-center gap-1.5 rounded-2xl border-2 px-2.5 active:scale-95 ${isOn ? "border-[#1A1A1A] bg-[#1A1A1A]" : "border-gray-200 bg-white"}`}
          >
            <Text className={`text-xs font-bold ${isOn ? "text-white" : "text-gray-500"}`}>{name}</Text>
            <MotiView
              animate={{ backgroundColor: isOn ? "#78C841" : "#F3F4F6" }}
              transition={{ type: "timing", duration: 200 }}
              style={styles.amount}
            >
              <Text className={`text-[9px] font-black ${isOn ? "text-black" : "text-gray-400"}`}>{amount}</Text>
            </MotiView>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  tabs: { height: TABS, flexGrow: 0 },
  heading: { height: HEADING },
  line: { gap: DISH_GAP },
  empty: { height: EMPTY - DISH_GAP, marginBottom: DISH_GAP },
  count: { boxShadow: "0 1px 2px rgba(0,0,0,0.05)" },
  amount: {
    minWidth: 18,
    height: 18,
    borderRadius: 8,
    paddingHorizontal: 6,
    alignItems: "center",
    justifyContent: "center",
  },
});
