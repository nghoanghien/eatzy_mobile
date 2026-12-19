import React, {
  forwardRef,
  memo,
  useCallback,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { measureView, type Rect } from "@/components/fly/flyToCart";
import { ActivityIndicator, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { Dish, DishVariant, OptionChoice, OptionGroup } from "@repo/types";
import { formatVnd } from "@repo/lib";
import {
  EmptyState,
  SheetPanel,
  TwoColumns,
  webTiming,
  useIsFilled,
  useIsTablet,
  useItemSheet,
  usePageWidth,
} from "@repo/app-ui";
import {
  AlertCircle,
  AnimatePresence,
  Check,
  ChefHat,
  ImageWithFallback,
  MotiView,
  Plus,
  Users,
  Utensils,
  X,
  Overlay,
  OverlayBackdrop,
  Pressable,
  playCountSound,
} from "@repo/ui";

export interface DishCustomizePayload {
  variant?: DishVariant;
  addons: { id: string; name: string; price: number }[];
  groups?: {
    id: string;
    title: string;
    options: { id: string; name: string; price: number }[];
  }[];
  quantity: number;
  totalPrice: number;
}

/** `startRect` = window rect of the confirm button, used as the origin of the fly-to-cart animation. */
type ConfirmDish = (dish: Dish, payload: DishCustomizePayload, startRect?: Rect) => void | Promise<void>;

export interface DishCustomizeHandle {
  open: (dish: Dish) => void;
  close: () => void;
}

interface DishCustomizeDrawerProps {
  /** Any dish of the menu: the drawer is built with it before one is tapped. */
  firstDish?: Dish;
  onConfirm: ConfirmDish;
}

const VARIANT_PREFIX = "variant";

/**
 * Bottom drawer to pick quantity, variant and option groups before adding a dish to the cart. Keeps to itself whether
 * it is open: the menu behind it must not render for that.
 */
const DishCustomizeDrawer = memo(
  forwardRef<DishCustomizeHandle, DishCustomizeDrawerProps>(function DishCustomizeDrawer(
    { firstDish, onConfirm },
    ref,
  ) {
    const isTablet = useIsTablet();
    // As high as the screen on a tablet, whatever is in it: there it can move before it is filled
    const sheet = useItemSheet(firstDish, 1500, { isInstant: isTablet });
    const { open, close } = sheet;
    useImperativeHandle(ref, () => ({ open, close }), [open, close]);

    // Same function every time, or the content would render along with the page
    const latest = useRef(onConfirm);
    latest.current = onConfirm;
    const confirm = useCallback<ConfirmDish>((...args) => latest.current(...args), []);

    if (!sheet.item) return null;
    return (
      <Overlay
        visible={sheet.isOpen}
        name={sheet.name}
        keepMounted={sheet.isPrepared}
        animationType="panel"
        onRequestClose={close}
      >
        <View className="flex-1 justify-end">
          <OverlayBackdrop name={sheet.backdropName} className="bg-black/40" onPress={close} />
          <SheetPanel
            radius={isTablet ? 48 : 32}
            maxHeight="90%"
            isDrawer
            isFlush
            className="border-t border-gray-200 bg-[#F7F7F7]"
          >
            <DishOptions
              dish={sheet.item}
              session={sheet.session}
              isAway={isTablet && !sheet.isInUse}
              onClose={close}
              onConfirm={confirm}
            />
          </SheetPanel>
        </View>
      </Overlay>
    );
  }),
);

export default DishCustomizeDrawer;

const OptionList = ({ children }: { children: React.ReactNode }) => (
  <View className="p-4 pt-0 gap-1.5">{children}</View>
);
const OptionPairs = ({ children }: { children: React.ReactNode }) => (
  <View className="p-4 pt-0">
    <TwoColumns gap={12}>{children}</TwoColumns>
  </View>
);

/** Plain, since nothing should move but the drawer. */
const OptionsWaiting = () => (
  <View className="gap-6 px-8 pb-6 pt-5">
    {[2, 1].map((rows) => (
      <View key={rows} className="gap-4 rounded-[32px] border border-gray-100/50 bg-white p-6">
        <View className="flex-row items-center gap-3">
          <View className="h-12 w-12 rounded-full bg-gray-100" />
          <View className="h-4 w-40 rounded-md bg-gray-100" />
        </View>
        {Array.from({ length: rows }, (_, i) => (
          <View key={i} className="flex-row gap-3">
            <View className="h-16 flex-1 rounded-[28px] bg-gray-100" />
            <View className="h-16 flex-1 rounded-[28px] bg-gray-100" />
          </View>
        ))}
      </View>
    ))}
  </View>
);

interface DishOptionsProps {
  dish: Dish;
  /** Another number: a new visit, nothing chosen yet. */
  session: number;
  /** Out of sight. It shows no dish then, as the next one may be another. */
  isAway: boolean;
  onClose: () => void;
  onConfirm: ConfirmDish;
}

/** Does not know whether the drawer is open, so that opening and closing leave the options alone. */
const DishOptions = memo(function DishOptions({ dish, session, isAway, onClose, onConfirm }: DishOptionsProps) {
  const insets = useSafeAreaInsets();
  const isTablet = useIsTablet();
  const isBroad = usePageWidth() >= 1000;
  const titleSize = isBroad ? 48 : 36;
  const [selectedVariantId, setSelectedVariantId] = useState<string | null>(null);
  const [selectedAddonIds, setSelectedAddonIds] = useState<Record<string, Set<string>>>({});
  const [qty, setQty] = useState(1);
  const [isAdding, setIsAdding] = useState(false);
  const scrollRef = useRef<ScrollView>(null);
  const confirmRef = useRef<View>(null);
  // Offsets of the options area, the group list inside it and each group inside that list
  const optionsY = useRef(0);
  const groupsY = useRef(0);
  const groupY = useRef<Record<string, number>>({});
  const [activeGroupId, setActiveGroupId] = useState<string | null>(null);

  // Nothing is chosen when a dish is opened. While rendering, so that the last choices are never on the screen
  const visit = `${session}-${dish.id}`;
  // The options take the longest to build: grey shapes until the drawer has stopped
  const isFilled = useIsFilled(isAway ? "" : visit) && !isAway;
  const [lastVisit, setLastVisit] = useState(visit);
  if (visit !== lastVisit) {
    setLastVisit(visit);
    setSelectedVariantId(null);
    setSelectedAddonIds({});
    setQty(1);
  }
  useLayoutEffect(() => {
    scrollRef.current?.scrollTo({ y: 0, animated: false });
  }, [visit]);

  const optionGroups: OptionGroup[] = useMemo(() => {
    const og = dish.optionGroups;
    if (og && Array.isArray(og)) return og as OptionGroup[];
    const legacy = (dish as unknown as { addonGroups?: OptionGroup[] }).addonGroups;
    return Array.isArray(legacy) ? legacy : [];
  }, [dish]);

  const variantGroup = useMemo<OptionGroup | null>(
    () =>
      optionGroups.find(
        (g) =>
          g.type === "variant" ||
          String(g.title || "")
            .toLowerCase()
            .startsWith(VARIANT_PREFIX),
      ) ?? null,
    [optionGroups],
  );

  const nonVariantGroups = useMemo<OptionGroup[]>(
    () =>
      optionGroups.filter(
        (g) =>
          g.type !== "variant" &&
          !String(g.title || "")
            .toLowerCase()
            .startsWith(VARIANT_PREFIX),
      ),
    [optionGroups],
  );

  useEffect(() => {
    setActiveGroupId(nonVariantGroups[0]?.id ?? null);
  }, [nonVariantGroups]);

  const variant = useMemo<DishVariant | undefined>(() => {
    if (variantGroup && Array.isArray(variantGroup.options) && variantGroup.options.length > 0) {
      const id = selectedVariantId ?? variantGroup.options.find((v) => v.isAvailable !== false)?.id;
      const found = variantGroup.options.find((v) => v.id === id && v.isAvailable !== false);
      return found ? { id: found.id, name: found.name, price: found.price } : undefined;
    }
    return undefined;
  }, [selectedVariantId, variantGroup]);

  const addons = useMemo(() => {
    const res: { id: string; name: string; price: number }[] = [];
    nonVariantGroups.forEach((g) => {
      const set = selectedAddonIds[g.id];
      if (!set) return;
      (g.options ?? []).forEach((opt) => {
        if (set.has(opt.id)) res.push({ id: opt.id, name: String(opt.name || ""), price: Number(opt.price || 0) });
      });
    });
    return res;
  }, [selectedAddonIds, nonVariantGroups]);

  const totalPrice =
    (Number(dish.price ?? 0) + Number(variant?.price ?? 0) + addons.reduce((s, a) => s + Number(a.price || 0), 0)) *
    qty;

  const canConfirm = useMemo(() => {
    if (dish.isAvailable === false) return false;
    if (variantGroup && variantGroup.options.length > 0 && !variant) return false;
    for (const g of nonVariantGroups) {
      const count = (selectedAddonIds[g.id] ?? new Set<string>()).size;
      if (g.required && (g.minSelect ?? 1) > count) return false;
      if (typeof g.minSelect === "number" && count < g.minSelect) return false;
      if (typeof g.maxSelect === "number" && count > g.maxSelect) return false;
    }
    return true;
  }, [dish.isAvailable, selectedAddonIds, nonVariantGroups, variant, variantGroup]);

  const changeQty = (next: number) => {
    if (next < 1) return;
    playCountSound(next);
    setQty(next);
  };

  const toggleAddon = (groupId: string, optionId: string) => {
    setSelectedAddonIds((prev) => {
      const set = new Set(prev[groupId] ?? new Set<string>());
      const isSingleSelect = nonVariantGroups.find((g) => g.id === groupId)?.maxSelect === 1;
      if (set.has(optionId)) {
        set.delete(optionId);
      } else {
        if (isSingleSelect) set.clear();
        set.add(optionId);
      }
      return { ...prev, [groupId]: set };
    });
  };

  const handleConfirm = async () => {
    setIsAdding(true);
    try {
      const startRect = (await measureView(confirmRef)) ?? undefined;
      await onConfirm(
        dish,
        {
          variant,
          addons,
          groups: [
            ...(variantGroup && variant
              ? [
                  {
                    id: String(variantGroup.id),
                    title: String(variantGroup.title || ""),
                    options: [{ id: String(variant.id), name: String(variant.name), price: Number(variant.price) }],
                  },
                ]
              : []),
            ...nonVariantGroups
              .map((g) => {
                const set = selectedAddonIds[g.id] ?? new Set<string>();
                return {
                  id: String(g.id),
                  title: String(g.title || ""),
                  options: (g.options ?? [])
                    .filter((o) => set.has(o.id))
                    .map((o) => ({ id: String(o.id), name: String(o.name || ""), price: Number(o.price || 0) })),
                };
              })
              .filter((g) => g.options.length > 0),
          ],
          quantity: qty,
          totalPrice,
        },
        startRect,
      );
    } finally {
      setIsAdding(false);
    }
  };

  const quantity = (
    <View
      className={`flex-row items-center justify-center bg-gray-200 rounded-[32px] ${isBroad ? "gap-14 self-center px-8 py-4" : isTablet ? "gap-5 px-4 py-4" : "gap-8 px-4 py-3 mx-[52px] mt-5 mb-10"}`}
      style={{ boxShadow: "0 1px 2px rgba(0,0,0,0.05)" }}
    >
      <Pressable onPress={() => changeQty(qty - 1)} className="w-8 h-8 items-center justify-center active:scale-90">
        <Text className="text-4xl font-semibold text-gray-600 leading-9">−</Text>
      </Pressable>
      <View className="items-center gap-1">
        <Text className="text-base text-gray-800 font-semibold">Quantity</Text>
        <View className="flex-row items-center">
          <Users size={32} color="#1A1A1A" />
          <View className="h-9 w-12">
            <AnimatePresence exitBeforeEnter initial={false}>
              <MotiView
                key={qty}
                from={{ opacity: 0, translateY: 8 }}
                animate={{ opacity: 1, translateY: 0 }}
                exit={{ opacity: 0, translateY: -8 }}
                transition={webTiming(200)}
                className="absolute inset-0 items-center justify-center"
              >
                <Text className="text-3xl font-bold text-[#1A1A1A]">{qty}</Text>
              </MotiView>
            </AnimatePresence>
          </View>
        </View>
        <Text className="text-xs text-gray-500">
          {qty} {qty === 1 ? "person" : "persons"}
        </Text>
      </View>
      <Pressable onPress={() => changeQty(qty + 1)} className="w-8 h-8 items-center justify-center active:scale-90">
        <Text className="text-3xl font-bold text-gray-600 leading-9">+</Text>
      </Pressable>
    </View>
  );
  const variants =
    variantGroup && variantGroup.options?.length > 0 ? (
      <View className="px-5 flex-row flex-wrap gap-3 mb-2">
        {(variantGroup.options as OptionChoice[]).map((v) => {
          const active = (variant?.id ?? null) === v.id;
          return (
            <Pressable
              key={v.id}
              sound="tap"
              onPress={() => setSelectedVariantId(v.id)}
              disabled={v.isAvailable === false}
              style={{ opacity: v.isAvailable === false ? 0.4 : 1 }}
              className={`px-4 py-2.5 rounded-[18px] border-2 items-center min-w-[100px] flex-1 ${
                active ? "bg-lime-500 border-lime-400" : "bg-white border-gray-100"
              }`}
            >
              <Text
                className={`text-[12px] uppercase tracking-wider mb-0.5 ${active ? "text-white/90 font-bold" : "text-gray-500 font-medium"}`}
              >
                {v.name}
              </Text>
              <Text className={`text-sm font-anton ${active ? "text-white" : "text-gray-500"}`}>
                {v.isAvailable === false ? "Unavailable" : formatVnd((dish.price ?? 0) + Number(v.price || 0))}
              </Text>
            </Pressable>
          );
        })}
      </View>
    ) : null;
  const groupTabs = nonVariantGroups.length > 0 && (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      className={`border-b-2 border-gray-200 flex-grow-0 ${isTablet ? "" : "mt-4 mx-5"}`}
      contentContainerStyle={{ gap: isTablet ? 24 : 16, paddingHorizontal: 8, paddingTop: 8, paddingBottom: 16 }}
    >
      {nonVariantGroups.map((g) => {
        const count = (selectedAddonIds[g.id] ?? new Set<string>()).size;
        const unmet = (g.required || typeof g.minSelect === "number") && count < (g.minSelect ?? 1);
        return (
          <Pressable
            key={g.id}
            sound="tap"
            onPress={() => {
              setActiveGroupId(g.id);
              scrollRef.current?.scrollTo({
                y: optionsY.current + groupsY.current + (groupY.current[g.id] ?? 0) - 12,
                animated: true,
              });
            }}
            className="relative px-3 py-2"
          >
            <Text
              className={`${isTablet ? "text-2xl leading-[36px]" : "text-lg"} font-semibold font-anton ${activeGroupId === g.id ? "text-[#1A1A1A]" : "text-[#555]"}`}
            >
              {String(g.title || "").toUpperCase()}
            </Text>
            {unmet && <View className="absolute top-0.5 right-0 w-3 h-3 rounded-full bg-red-500 border border-white" />}
          </Pressable>
        );
      })}
    </ScrollView>
  );
  const Options = isBroad ? OptionPairs : OptionList;
  const groups = (
    <View
      className={isTablet ? "gap-6 px-8 pb-6 pt-5" : "px-4 py-5 gap-5"}
      onLayout={(e) => {
        groupsY.current = e.nativeEvent.layout.y;
      }}
    >
      {nonVariantGroups.length > 0 ? (
        nonVariantGroups.map((g) => {
          const set = selectedAddonIds[g.id] ?? new Set<string>();
          const count = set.size;
          const isSatisfied = (!g.required || count >= (g.minSelect ?? 1)) && (!g.maxSelect || count <= g.maxSelect);
          const isRequired = g.required || (g.minSelect ?? 0) > 0;

          return (
            <View
              key={g.id}
              onLayout={(e) => {
                groupY.current[g.id] = e.nativeEvent.layout.y;
              }}
              className="bg-white rounded-[32px] border border-gray-100/50"
              style={{ boxShadow: "0 4px 20px rgba(0,0,0,0.03)" }}
            >
              <View className={`px-6 flex-row items-center justify-between ${isTablet ? "py-5" : "py-4"}`}>
                <View className="flex-row items-center gap-3 flex-1 min-w-0">
                  <View
                    className={`rounded-full bg-lime-100 items-center justify-center ${isTablet ? "h-12 w-12" : "w-10 h-10"}`}
                  >
                    <ChefHat size={isTablet ? 24 : 20} color="#65A30D" />
                  </View>
                  <View className="flex-1 min-w-0">
                    <Text
                      numberOfLines={1}
                      className={`font-bold text-[#1A1A1A] ${isTablet ? "text-lg" : "text-base"}`}
                    >
                      {String(g.title || "")}
                    </Text>
                    {(typeof g.minSelect === "number" || typeof g.maxSelect === "number") && (
                      <Text
                        numberOfLines={1}
                        className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mt-1"
                      >
                        {typeof g.minSelect === "number" ? `Min ${g.minSelect}` : "Optional"}
                        {typeof g.maxSelect === "number" ? ` • Max ${g.maxSelect}` : ""}
                      </Text>
                    )}
                  </View>
                </View>

                {(isSatisfied || isRequired) && (
                  <View
                    className={`flex-row items-center border-2 rounded-full ${
                      isSatisfied ? "p-1 bg-lime-50 border-lime-100" : "pl-1.5 pr-3 py-1.5 bg-red-50 border-red-100"
                    }`}
                  >
                    <View
                      className={`w-5 h-5 rounded-full items-center justify-center ${isSatisfied ? "bg-lime-200" : "bg-red-100"}`}
                    >
                      {isSatisfied ? (
                        <Check size={13} color="#4D7C0F" strokeWidth={5} />
                      ) : (
                        <AlertCircle size={10} color="#DC2626" strokeWidth={3} />
                      )}
                    </View>
                    {!isSatisfied && (
                      <Text
                        className={`ml-1.5 font-bold tracking-tight text-red-500 uppercase ${isTablet ? "text-[11px]" : "text-[9px]"}`}
                      >
                        {isTablet ? "Selection required" : "Required"}
                      </Text>
                    )}
                  </View>
                )}
              </View>

              <Options>
                {(g.options ?? []).map((opt) => {
                  const active = set.has(opt.id);
                  const disable =
                    !active &&
                    (opt.isAvailable === false ||
                      (typeof g.maxSelect === "number" && g.maxSelect > 1 && set.size >= g.maxSelect));
                  return (
                    <Pressable
                      key={opt.id}
                      sound="tap"
                      onPress={() => toggleAddon(g.id, opt.id)}
                      disabled={disable}
                      className={`flex-row items-center border-2 ${isTablet ? "gap-3 rounded-[28px] p-2.5" : "gap-3 p-2 rounded-[24px]"} ${
                        active ? "bg-lime-50 border-lime-100" : "bg-white border-gray-50"
                      }`}
                      style={{ opacity: disable ? 0.4 : 1 }}
                    >
                      <View
                        className={`items-center justify-center ${isTablet ? "h-11 w-11 rounded-[18px]" : "w-9 h-9 rounded-[14px]"} ${active ? "bg-lime-200" : "bg-gray-50"}`}
                      >
                        <Utensils size={18} color={active ? "#4D7C0F" : "#9CA3AF"} strokeWidth={2.2} />
                      </View>
                      <View className="flex-1 min-w-0">
                        <Text
                          className={`${isTablet ? "text-[15px]" : "text-sm"} font-bold tracking-tight ${active ? "text-[#1A1A1A]" : "text-gray-500"}`}
                        >
                          {String(opt.name || "")}
                        </Text>
                        <Text
                          className={`font-semibold ${isTablet ? "text-[13px]" : Number(opt.price || 0) === 0 ? "text-[9px]" : "text-[11px]"} ${active ? "text-lime-600/80" : "text-gray-400"}`}
                        >
                          {opt.isAvailable === false
                            ? "Unavailable"
                            : Number(opt.price || 0) === 0
                              ? "Free"
                              : `+ ${formatVnd(Number(opt.price || 0))}`}
                        </Text>
                      </View>
                      <MotiView
                        animate={{ scale: active ? 1 : 0.9, backgroundColor: active ? "#84CC16" : "#F3F4F6" }}
                        transition={webTiming(500)}
                        className="w-7 h-7 rounded-full items-center justify-center"
                      >
                        {active ? <Check size={14} color="#fff" strokeWidth={4} /> : null}
                      </MotiView>
                    </Pressable>
                  );
                })}
              </Options>
            </View>
          );
        })
      ) : (
        <EmptyState
          icon={ChefHat}
          title="No extra options"
          description="This dish is made just as it is on the menu."
          className="py-10"
        />
      )}
    </View>
  );
  const button = (
    <View ref={confirmRef} collapsable={false} className="w-full max-w-[420px]">
      <Pressable
        disabled={!canConfirm || isAdding}
        onPress={handleConfirm}
        className={`w-full h-[72px] rounded-[32px] flex-row items-center justify-between px-4 active:scale-[0.98] ${
          canConfirm && !isAdding ? "bg-lime-500" : "bg-gray-200"
        }`}
      >
        <View className="flex-row items-center gap-3">
          {isAdding ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <View
              className={`w-10 h-10 rounded-2xl items-center justify-center ${canConfirm ? "bg-white/20" : "bg-black/5"}`}
            >
              <Plus size={20} color="#fff" strokeWidth={3} />
            </View>
          )}
          <Text className={`text-base font-bold tracking-tight ${canConfirm ? "text-white" : "text-gray-400"}`}>
            {isAdding ? "Adding..." : "Add to cart"}
          </Text>
        </View>
        <View className="flex-row items-center gap-3">
          <View className="h-8 w-px bg-white/20 mx-1" />
          <View className="items-end">
            <Text
              className={`text-[10px] uppercase font-black tracking-[2px] opacity-70 mb-1 ${canConfirm ? "text-white" : "text-gray-400"}`}
            >
              Total
            </Text>
            <Text className={`text-[20px] font-anton ${canConfirm ? "text-white" : "text-gray-400"}`}>
              {formatVnd(totalPrice)}
            </Text>
          </View>
        </View>
      </Pressable>
    </View>
  );

  if (isTablet)
    return (
      <View className="flex-row" style={{ height: "100%" }}>
        <ScrollView
          className="border-r border-gray-100 bg-white"
          style={{ width: "40%", flexGrow: 0 }}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ padding: isBroad ? 32 : 24, paddingBottom: insets.bottom + 48, gap: 24 }}
        >
          {isAway ? (
            <View className="justify-center gap-3" style={{ height: Math.round(titleSize * 1.3) + 27 }}>
              <View className="h-9 w-2/3 rounded-xl bg-gray-100" />
              <View className="h-3 w-1/2 rounded-md bg-gray-100" />
            </View>
          ) : (
            <View>
              <Text
                className="font-anton font-extrabold uppercase text-[#1A1A1A]"
                style={{ fontSize: titleSize, lineHeight: Math.round(titleSize * 1.3) }}
              >
                {dish.name}
              </Text>
              {dish.description ? (
                <Text className="mt-1.5 text-sm leading-[21px] text-[#555]">{dish.description}</Text>
              ) : null}
            </View>
          )}
          {quantity}
          <View
            className="w-full overflow-hidden rounded-[44px] bg-gray-100"
            style={{ aspectRatio: 16 / 12, boxShadow: "0 1px 3px rgba(0,0,0,0.1)" }}
          >
            {isAway ? null : (
              <ImageWithFallback
                src={dish.imageUrl || ""}
                placeholderMode="vertical"
                className="h-full w-full"
                containerClassName="h-full w-full"
                contentFit="cover"
                transition={200}
              />
            )}
          </View>
          <View className="-mx-5">{isFilled ? variants : null}</View>
        </ScrollView>
        <View className="flex-1 bg-[#F8F9FA]">
          <View className="flex-row items-center gap-3 pl-8 pr-6 pt-5">
            <View className="min-h-[72px] min-w-0 flex-1">{isFilled ? groupTabs : null}</View>
            <Pressable
              onPress={onClose}
              accessibilityLabel="Close"
              className="h-12 w-12 items-center justify-center rounded-full bg-gray-200/70 active:scale-90"
            >
              <X size={22} color="#4B5563" />
            </Pressable>
          </View>
          <ScrollView ref={scrollRef} className="flex-1" showsVerticalScrollIndicator={false}>
            {isFilled ? groups : <OptionsWaiting />}
          </ScrollView>
          <View
            className="items-center border-t border-gray-100 bg-white px-8 pt-5"
            style={{ paddingBottom: insets.bottom + 20 }}
          >
            {button}
          </View>
        </View>
      </View>
    );

  return (
    <>
      {/* Sticky header */}
      <View className="bg-[#F7F7F7] px-6 py-4 border-b border-gray-200 flex-row items-start gap-4">
        <View className="flex-1 min-w-0 pt-1">
          <Text numberOfLines={1} className="text-[28px] font-anton font-extrabold text-[#1A1A1A]">
            {dish.name.toUpperCase()}
          </Text>
          {dish.description ? (
            <Text numberOfLines={2} className="text-xs text-[#555] mt-0.5 leading-4">
              {dish.description}
            </Text>
          ) : null}
        </View>
        <Pressable onPress={onClose} className="p-4 bg-gray-100 rounded-full items-center justify-center">
          <X size={20} color="#4B5563" />
        </Pressable>
      </View>

      <ScrollView
        ref={scrollRef}
        className="flex-grow-0"
        contentContainerStyle={{ paddingBottom: 130 + insets.bottom }}
        showsVerticalScrollIndicator={false}
      >
        {quantity}
        {variants}

        <View
          className="bg-[#f8f9fa] border-t border-gray-100"
          onLayout={(e) => {
            optionsY.current = e.nativeEvent.layout.y;
          }}
        >
          {groupTabs}
          {groups}
        </View>
      </ScrollView>

      {/* Fixed footer */}
      <View
        className="absolute bottom-0 left-0 right-0 px-4 pt-4 bg-white/90 border-t border-gray-100 items-center"
        style={{ paddingBottom: insets.bottom + 12 }}
      >
        {button}
      </View>
    </>
  );
});
