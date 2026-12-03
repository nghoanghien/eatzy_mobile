import React, { useCallback, useEffect, useRef, useState } from "react";
import { ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  EmptyState,
  ItemSheet,
  PullToRefresh,
  ShimmerBox,
  useIsPageVisible,
  useItemSheetHandle,
  useReload,
  webTiming,
} from "@repo/app-ui";
import { NAV_SPACE, PageHeader, Tabs, useHeaderHeight, useNavOnScroll, type HeaderAction } from "@repo/app-ui/kit";
import { ChefHat, MotiView, Package, Plus, RefreshCw } from "@repo/ui";
import type { Ingredient } from "@/services/restaurant-api/ops";
import { IngredientSheet } from "./IngredientSheet";
import { MoveSheet } from "./MoveSheet";
import { RecipeSheet } from "./RecipeSheet";
import { RecipesView } from "./RecipesView";
import { StockView } from "./StockView";
import { useStockTab, type StockTab } from "./stockTab";
import { useStoreOps, type Meal, type StockItem } from "./useStoreOps";

const TABS = [
  { id: "stock", label: "Stock", icon: Package },
  { id: "recipes", label: "Recipes", icon: ChefHat },
] as const satisfies readonly { id: StockTab; label: string; icon: typeof Package }[];

const SEARCHES: Partial<Record<StockTab, string>> = {
  stock: "Search ingredients",
  recipes: "Search dishes",
};
const TAB_ROW = 60;

type Form<T> = { id: number; value?: T };
const NEW = { id: 0 };

export function InventoryPage() {
  const insets = useSafeAreaInsets();
  const top = useHeaderHeight() + TAB_ROW;
  const onScroll = useNavOnScroll();
  const isVisible = useIsPageVisible();
  const [isSeen, setIsSeen] = useState(isVisible);
  useEffect(() => {
    if (isVisible) setIsSeen(true);
  }, [isVisible]);
  const ops = useStoreOps(isSeen);
  const [tab, setTab] = useStockTab();
  const [search, setSearch] = useState("");
  const scroll = useRef<ScrollView>(null);
  const { isReloading, reload } = useReload(ops.refresh);

  // Another part can also be opened from the advisor
  const [shown, setShown] = useState(tab);
  const direction = useRef(1);
  if (shown !== tab) {
    const at = (id: StockTab) => TABS.findIndex((one) => one.id === id);
    direction.current = at(tab) > at(shown) ? 1 : -1;
    setShown(tab);
    setSearch("");
  }
  useEffect(() => scroll.current?.scrollTo({ y: 0, animated: false }), [tab]);

  const { handle: moveSheet, open: openMove } = useItemSheetHandle<StockItem>();
  const { handle: ingredientSheet, open: openIngredient } = useItemSheetHandle<Form<Ingredient>>();
  const { handle: recipeSheet, open: openRecipe } = useItemSheetHandle<Meal>();
  const edit = useCallback(
    ({ ingredient }: StockItem) => openIngredient({ id: ingredient.id, value: ingredient }),
    [openIngredient],
  );

  const adding: Partial<Record<StockTab, HeaderAction>> = {
    stock: { icon: Plus, label: "Add an ingredient", onPress: () => openIngredient(NEW), isMain: true },
  };
  const add = adding[tab];
  const placeholder = SEARCHES[tab];

  return (
    <View className="flex-1 bg-[#F7F7F7]">
      <ScrollView
        ref={scroll}
        onScroll={onScroll}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingTop: top, paddingHorizontal: 12, paddingBottom: NAV_SPACE + insets.bottom }}
        refreshControl={<PullToRefresh onRefresh={reload} />}
      >
        {!ops.isLoading && !ops.isError && !isReloading ? (
          <MotiView
            key={tab}
            from={{ opacity: 0, translateX: 24 * direction.current }}
            animate={{ opacity: 1, translateX: 0 }}
            transition={webTiming(260)}
          >
            {tab === "stock" ? (
              <StockView ops={ops} search={search} onOpen={openMove} onAdd={() => openIngredient(NEW)} />
            ) : (
              <RecipesView ops={ops} search={search} onOpen={openRecipe} />
            )}
          </MotiView>
        ) : ops.isError && !isReloading ? (
          <EmptyState
            className="py-16"
            icon={RefreshCw}
            title="Could not load your stock"
            description="Check your connection and try again."
            buttonText="Try again"
            onButtonPress={() => void reload()}
          />
        ) : (
          <StockShimmer />
        )}
      </ScrollView>
      <PageHeader
        key={placeholder ?? "plain"}
        title="Stock"
        search={placeholder ? { value: search, onChange: setSearch, placeholder } : undefined}
        actions={add ? [add] : []}
        below={
          <View className="px-4 pb-3">
            <Tabs tabs={TABS} value={tab} onChange={setTab} />
          </View>
        }
      />

      <ItemSheet handle={moveSheet} first={null} delay={0} isKeyed>
        {(sheet, key) =>
          sheet.item ? <MoveSheet key={key} sheet={sheet} item={sheet.item} write={ops.write} onEdit={edit} /> : null
        }
      </ItemSheet>
      <ItemSheet handle={ingredientSheet} first={null} delay={0} isKeyed>
        {(sheet, key) =>
          sheet.item ? <IngredientSheet key={key} sheet={sheet} ingredient={sheet.item.value} ops={ops} /> : null
        }
      </ItemSheet>
      <ItemSheet handle={recipeSheet} first={null} delay={0} isKeyed>
        {(sheet, key) => (sheet.item ? <RecipeSheet key={key} sheet={sheet} meal={sheet.item} ops={ops} /> : null)}
      </ItemSheet>
    </View>
  );
}

const StockShimmer = () => (
  <View className="gap-3">
    <View className="flex-row gap-2">
      <ShimmerBox tone="gray100" className="h-[118px] flex-1 rounded-[32px]" />
      <ShimmerBox tone="gray100" className="h-[118px] flex-1 rounded-[32px]" />
    </View>
    <ShimmerBox tone="gray100" className="h-[52px] rounded-3xl" />
    {[0, 1, 2, 3].map((row) => (
      <ShimmerBox key={row} tone="gray100" className="h-[142px] rounded-[32px]" />
    ))}
  </View>
);
