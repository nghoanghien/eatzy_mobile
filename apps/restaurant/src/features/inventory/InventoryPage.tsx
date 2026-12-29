import React, { useCallback, useEffect, useRef, useState } from "react";
import { ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  Columns,
  EmptyState,
  ItemSheet,
  PullToRefresh,
  ShimmerBox,
  useIsPageVisible,
  useItemSheetHandle,
  usePageSide,
  useReload,
} from "@repo/app-ui";
import { NAV_SPACE, PageHeader, Panes, useHeaderHeight, useNavOnScroll, type HeaderAction } from "@repo/app-ui/kit";
import { Plus, RefreshCw } from "@repo/ui";
import { DishShimmer } from "@/features/menu/DishRow";
import { HoursSheet } from "@/features/store/HoursSheet";
import { serializeSchedule, parseSchedule } from "@/features/store/schedule";
import { restaurantApi } from "@/services/restaurant-api";
import type { Ingredient, Supplier } from "@/services/restaurant-api/ops";
import { CHOICE_WIDTH, Centred, Figures } from "@/features/reports/ReportKit";
import { PAGE_TABS, PageTabs, TABS_FADE } from "@/shared/PageTabs";
import { IngredientSheet } from "./IngredientSheet";
import { MoveSheet } from "./MoveSheet";
import { ClosureSheet, OpeningView } from "./OpeningView";
import { RecipeSheet } from "./RecipeSheet";
import { RecipesView } from "./RecipesView";
import { ShiftSheet, ShiftsView, newShift, type PlacedShift } from "./ShiftsView";
import { StockView } from "./StockView";
import { SupplierSheet, SuppliersView } from "./SuppliersView";
import { hoursFromWeek, weekFromHours } from "./kitchen";
import { useStockTab, type StockTab } from "./stockTab";
import { useStoreOps, type Meal, type StockItem } from "./useStoreOps";

const TABS = [
  { id: "stock", label: "Stock" },
  { id: "recipes", label: "Recipes" },
  { id: "suppliers", label: "Suppliers" },
  { id: "shifts", label: "Shifts" },
  { id: "hours", label: "Hours" },
] as const satisfies readonly { id: StockTab; label: string }[];
/** Without the shifts and the hours. */
const KITCHEN_TABS = TABS.slice(0, 3);

const SEARCHES: Partial<Record<StockTab, string>> = {
  stock: "Search ingredients",
  recipes: "Search dishes",
  suppliers: "Search suppliers",
};
/** Monday is 1. */
const todayOfWeek = () => new Date().getDay() || 7;

type Form<T> = { id: number; value?: T };
const NEW = { id: 0 };

export function InventoryPage() {
  const insets = useSafeAreaInsets();
  const top = useHeaderHeight() + PAGE_TABS;
  const side = usePageSide(1180);
  const onScroll = useNavOnScroll();
  const isVisible = useIsPageVisible();
  const [isSeen, setIsSeen] = useState(isVisible);
  useEffect(() => {
    if (isVisible) setIsSeen(true);
  }, [isVisible]);
  const ops = useStoreOps(isSeen);
  const [tab, setTab] = useStockTab();
  const [search, setSearch] = useState("");
  const [day, setDay] = useState(todayOfWeek);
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
  const { handle: supplierSheet, open: openSupplier } = useItemSheetHandle<Form<Supplier>>();
  const { handle: shiftSheet, open: openShift } = useItemSheetHandle<Form<PlacedShift>>();
  const { handle: hoursSheet, open: openHours } = useItemSheetHandle<{ id: number }>();
  const { handle: closureSheet, open: openClosure } = useItemSheetHandle<{ id: number }>();
  const openPlaced = useCallback((value: PlacedShift) => openShift({ id: value.at + 1, value }), [openShift]);
  const edit = useCallback(
    ({ ingredient }: StockItem) => openIngredient({ id: ingredient.id, value: ingredient }),
    [openIngredient],
  );

  const adding: Partial<Record<StockTab, HeaderAction>> = {
    stock: {
      icon: Plus,
      label: "Add an ingredient",
      text: "Add ingredient",
      onPress: () => openIngredient(NEW),
      isMain: true,
    },
    suppliers: {
      icon: Plus,
      label: "Add a supplier",
      text: "Add supplier",
      onPress: () => openSupplier(NEW),
      isMain: true,
    },
    shifts: {
      icon: Plus,
      label: "Add a shift",
      text: "Add shift",
      onPress: () => openPlaced(newShift(day)),
      isMain: true,
    },
    hours: { icon: Plus, label: "Add a day off", text: "Add day off", onPress: () => openClosure(NEW), isMain: true },
  };
  const add = adding[tab];
  const placeholder = SEARCHES[tab];
  const schedule = ops.hours ? serializeSchedule(weekFromHours(ops.hours)) : undefined;

  return (
    <View className="flex-1 bg-[#F7F7F7]">
      <ScrollView
        ref={scroll}
        onScroll={onScroll}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingTop: top, paddingHorizontal: side, paddingBottom: NAV_SPACE + insets.bottom }}
        refreshControl={<PullToRefresh onRefresh={reload} />}
      >
        {!ops.isLoading && !ops.isError && !isReloading ? (
          <Panes value={tab} direction={direction.current} waiting={<StockShimmer tab={tab} />}>
            {(id) =>
              id === "stock" ? (
                <StockView ops={ops} search={search} onOpen={openMove} onAdd={() => openIngredient(NEW)} />
              ) : id === "recipes" ? (
                <RecipesView ops={ops} search={search} onOpen={openRecipe} />
              ) : id === "suppliers" ? (
                <SuppliersView
                  ops={ops}
                  search={search}
                  onOpen={(value) => openSupplier({ id: value.id, value })}
                  onAdd={() => openSupplier(NEW)}
                />
              ) : id === "shifts" ? (
                <ShiftsView shifts={ops.shifts} day={day} onDay={setDay} onOpen={openPlaced} />
              ) : (
                <OpeningView ops={ops} onEdit={() => openHours(NEW)} onAddClosure={() => openClosure(NEW)} />
              )
            }
          </Panes>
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
          <StockShimmer tab={tab} />
        )}
      </ScrollView>
      <PageHeader
        title={ops.mayPlan ? "Stock & shifts" : "Stock"}
        fade={TABS_FADE}
        search={placeholder ? { value: search, onChange: setSearch, placeholder } : undefined}
        actions={add ? [add] : []}
        below={<PageTabs tabs={ops.mayPlan ? TABS : KITCHEN_TABS} value={tab} onChange={setTab} />}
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
      <ItemSheet handle={supplierSheet} first={null} delay={0} isKeyed>
        {(sheet, key) =>
          sheet.item ? <SupplierSheet key={key} sheet={sheet} supplier={sheet.item.value} ops={ops} /> : null
        }
      </ItemSheet>
      <ItemSheet handle={shiftSheet} first={null} delay={0} isKeyed>
        {(sheet, key) =>
          sheet.item?.value ? <ShiftSheet key={key} sheet={sheet} placed={sheet.item.value} ops={ops} /> : null
        }
      </ItemSheet>
      <ItemSheet handle={hoursSheet} first={null} delay={0} isKeyed>
        {(sheet, key) =>
          sheet.item ? <PlanningHours key={key} sheet={sheet} schedule={schedule} write={ops.write} /> : null
        }
      </ItemSheet>
      <ItemSheet handle={closureSheet} first={null} delay={0} isKeyed>
        {(sheet, key) => (sheet.item ? <ClosureSheet key={key} sheet={sheet} ops={ops} /> : null)}
      </ItemSheet>
    </View>
  );
}

interface PlanningHoursProps {
  sheet: React.ComponentProps<typeof HoursSheet>["sheet"];
  schedule?: string;
  write: ReturnType<typeof useStoreOps>["write"];
}

/** The same timetable as for the store page, for the hours the advisor works with. */
function PlanningHours({ sheet, schedule, write }: PlanningHoursProps) {
  const [isSaving, setIsSaving] = useState(false);
  return (
    <HoursSheet
      sheet={sheet}
      schedule={schedule}
      isSaving={isSaving}
      question="The advisor will plan with these hours."
      result="The advisor plans with them from now on."
      onSave={async (next) => {
        const parsed = parseSchedule(next);
        if (parsed.kind !== "valid") return;
        setIsSaving(true);
        try {
          await write(() => restaurantApi.ops.saveOpeningHours(hoursFromWeek(parsed.days)), ["hours"]);
        } finally {
          setIsSaving(false);
        }
      }}
    />
  );
}

/** The shapes of each part, few enough to be there right after a tap. */
function StockShimmer({ tab }: { tab: StockTab }) {
  if (tab === "hours")
    return (
      <Columns>
        <ShimmerBox tone="gray100" className="h-[460px] rounded-[32px]" />
        <ShimmerBox tone="gray100" className="h-[220px] rounded-[32px]" />
      </Columns>
    );
  const cards = (className: string) =>
    [0, 1, 2, 3, 4, 5].map((card) => (
      <ShimmerBox key={card} tone="gray100" className={`rounded-[32px] ${className}`} />
    ));
  if (tab === "suppliers")
    return (
      <Columns least={320} most={3}>
        {cards("h-[150px]")}
      </Columns>
    );
  return (
    <View className="gap-3">
      <Figures>
        <ShimmerBox tone="gray100" className="h-[118px] flex-1 rounded-[32px]" />
        <ShimmerBox tone="gray100" className="h-[118px] flex-1 rounded-[32px]" />
      </Figures>
      {tab === "recipes" ? (
        <Columns least={340}>
          {[0, 1, 2, 3, 4, 5].map((card) => (
            <DishShimmer key={card} />
          ))}
        </Columns>
      ) : (
        <>
          <Centred most={tab === "shifts" ? CHOICE_WIDTH + 80 : CHOICE_WIDTH}>
            <ShimmerBox
              tone="gray100"
              className={tab === "shifts" ? "h-[62px] rounded-[20px]" : "h-[52px] rounded-3xl"}
            />
          </Centred>
          {tab === "shifts" ? (
            <Columns>{cards("h-[126px]").slice(0, 4)}</Columns>
          ) : (
            <Columns least={320} most={3}>
              {cards("h-[142px]")}
            </Columns>
          )}
        </>
      )}
    </View>
  );
}
