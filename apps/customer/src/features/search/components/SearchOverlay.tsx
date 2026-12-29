import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { StyleSheet, Text, TextInput, View, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  AnimatePresence,
  Filter,
  Glass,
  Home,
  MotiView,
  Search,
  ShoppingCart,
  X,
  Overlay,
  Pressable,
  useOverlayClosing,
  useOverlaySettled,
  useOverlayState,
} from "@repo/ui";
import { useCart } from "@/features/cart/hooks/useCart";
import { useMobileBackHandler } from "@/hooks/useMobileBackHandler";
import { SEARCH_OVERLAY, useUIStore } from "@/store/uiStore";
import {
  FadeMask,
  FocusRing,
  SearchIcon,
  GlassBar,
  LoopView,
  SheetEntrance,
  useIdleReady,
  useIsTablet,
  usePageSide,
  WideButton,
} from "@repo/app-ui";
import { TABLET_HEADER } from "@/shared/tablet";
import { PhotoBackdrop } from "@/components/ui/PhotoBackdrop";
import FilterModal, { type SearchFilterValues } from "./FilterModal";

interface SearchOverlayProps {
  onClose: () => void;
  onSearch?: (query: string, filters?: Partial<SearchFilterValues>) => void;
  isSearchMode?: boolean;
  /** Search bar slides away while the result list scrolls down. */
  isSearchBarCompact?: boolean;
  isSearching?: boolean;
  searchQuery?: string;
  activeFilters?: SearchFilterValues;
  /** Clear search + recommended state and go back to Home (bottom home button). */
  onReturnHome?: () => void;
  onOpenCart?: () => void;
}

const TAP_SPRING = { stiffness: 180, damping: 10 };
/** Tailwind `shadow-xl` */
const HOME_SHADOW = { boxShadow: "0 20px 25px -5px rgba(0,0,0,0.1), 0 8px 10px -6px rgba(0,0,0,0.1)" };
/** The dishes have Vietnamese names, so that is what is searched for. */
const QUICK_SEARCH_TAGS = [
  { label: "Rice", query: "Cơm" },
  { label: "Noodles", query: "Phở/Bún" },
  { label: "Milk tea", query: "Trà sữa" },
  { label: "Coffee", query: "Cà phê" },
  { label: "Snacks", query: "Ăn vặt" },
  { label: "Healthy", query: "Healthy" },
];
const DEFAULT_FILTERS: SearchFilterValues = { minPrice: 0, maxPrice: 500000, sort: "recommended", category: null };

const countFilters = ({ minPrice, maxPrice, sort, category }: SearchFilterValues) =>
  [minPrice > 0 || maxPrice < DEFAULT_FILTERS.maxPrice, sort !== DEFAULT_FILTERS.sort, !!category].filter(Boolean)
    .length;

/** What the bar at the top of a tablet has at the left and at the right of the search field. */
const WIDE_BAR = { left: 212, right: 148 };
/** Of the `WideButton` in it. */
const BUTTON = { height: 48, radius: 20 };

const BAR_SPRING = { type: "spring", damping: 18, stiffness: 150 } as const;
const TAG_FROM = { opacity: 0, scale: 0.8, translateY: 10 };
const TAG_SPRINGS = QUICK_SEARCH_TAGS.map(
  (_, index) => ({ type: "spring", delay: 150 + index * 50, damping: 12, stiffness: 150 }) as const,
);

/** Brings up the keyboard once the overlay stands still, and takes it away with it. */
function KeyboardFollower({ input }: { input: React.RefObject<TextInput> }) {
  const isSettled = useOverlaySettled();
  const isClosing = useOverlayClosing();
  useEffect(() => {
    if (isSettled) input.current?.focus();
    else if (isClosing) input.current?.blur();
  }, [isSettled, isClosing, input]);
  return null;
}

interface SearchStartProps {
  query: string;
  onChangeQuery: (query: string) => void;
  isSearching: boolean;
  onSubmit: () => void;
  onSearch?: (query: string) => void;
  onClose: () => void;
}

/** The big search field with quick tags. Does not know whether it is open, so that opening it renders next to nothing. */
const SearchStart = memo(function SearchStart({
  query,
  onChangeQuery,
  isSearching,
  onSubmit,
  onSearch,
  onClose,
}: SearchStartProps) {
  const insets = useSafeAreaInsets();
  const side = usePageSide(640, 16);
  const { width: screenWidth, height: screenHeight } = useWindowDimensions();
  const input = useRef<TextInput>(null);
  const isTablet = useIsTablet();
  const barDrop = (screenHeight - insets.top) * 0.16;
  const barFrom = useMemo(
    () => ({
      opacity: 0,
      scale: 0.2,
      translateX: screenWidth / 2 - (isTablet ? 150 : 40),
      translateY: isTablet ? -barDrop : -58,
    }),
    [screenWidth, isTablet, barDrop],
  );

  return (
    <>
      <KeyboardFollower input={input} />
      <PhotoBackdrop />
      <Pressable className="flex-1" onPress={onClose}>
        <Pressable>
          {/* Grows out of the header search icon (web: shared `layoutId="search-bar"` morph) */}
          <SheetEntrance
            from={barFrom}
            transition={BAR_SPRING}
            style={{ marginHorizontal: side, marginTop: insets.top + barDrop }}
          >
            <Glass
              className={`flex-row items-center bg-white/10 backdrop-blur-xl border border-white/20 overflow-hidden ${
                isTablet ? "gap-4 px-7 h-20 rounded-[36px]" : "gap-3 px-5 h-16 rounded-[28px]"
              }`}
            >
              {isSearching && (
                <LoopView from={{ translateX: -200 }} to={{ translateX: 400 }} duration={1500} style={styles.sweep}>
                  <View className="flex-1 bg-white/20" />
                </LoopView>
              )}
              <Search size={isTablet ? 30 : 24} color="#fff" />
              <TextInput
                ref={input}
                value={query}
                onChangeText={onChangeQuery}
                onSubmitEditing={onSubmit}
                returnKeyType="search"
                placeholder="Search dishes, places..."
                placeholderTextColor="rgba(255,255,255,0.6)"
                className={`flex-1 min-w-0 font-semibold tracking-tight text-white ${isTablet ? "text-xl" : "text-[17px]"}`}
              />
              <Pressable
                onPress={onClose}
                className="w-10 h-10 rounded-full bg-white/10 border border-white/20 items-center justify-center"
              >
                <X size={20} color="#fff" />
              </Pressable>
            </Glass>
          </SheetEntrance>

          <View
            className={`flex-row flex-wrap justify-center ${isTablet ? "gap-3" : "gap-2"}`}
            style={{ paddingHorizontal: side, marginTop: isTablet ? 32 : (screenHeight - insets.top) * 0.12 - 64 }}
          >
            {QUICK_SEARCH_TAGS.map(({ label, query: wanted }, index) => (
              <SheetEntrance key={label} from={TAG_FROM} transition={TAG_SPRINGS[index]}>
                <Pressable
                  onPress={() => {
                    onChangeQuery(wanted);
                    onSearch?.(wanted);
                  }}
                  className={`rounded-2xl bg-white/10 border border-white/20 active:scale-95 ${isTablet ? "px-6 py-3" : "px-4 py-2"}`}
                >
                  <Text className={`text-white/90 font-medium ${isTablet ? "text-base" : "text-sm"}`}>{label}</Text>
                </Pressable>
              </SheetEntrance>
            ))}
          </View>
        </Pressable>
      </Pressable>
    </>
  );
});

/**
 * Two states, like the web component:
 *  1. open (`uiStore`) and not `isSearchMode` → dimmed overlay with the big search field + quick tags.
 *  2. `isSearchMode` → compact search bar docked to the top of the results, plus a bottom
 *     bar with Filters · Home · Cart.
 */
function SearchOverlay({
  onClose,
  onSearch,
  isSearchMode = false,
  isSearchBarCompact = false,
  isSearching = false,
  searchQuery = "",
  activeFilters,
  onReturnHome,
  onOpenCart,
}: SearchOverlayProps) {
  // Read here and not in the layout, which would render every overlay of the app with it
  const open = useUIStore((s) => s.isSearchOpen);
  const isStartOpen = open && !isSearchMode;
  // Built while the page is idle, so that the first tap opens it at once
  const isPrepared = useIdleReady(1800);
  // Once the results are there
  const isFilterPrepared = useIdleReady(900, isSearchMode);
  useMobileBackHandler(open, onClose);
  const insets = useSafeAreaInsets();
  const isTablet = useIsTablet();
  const { totalItems } = useCart();
  const isCartOpen = useUIStore((s) => s.isCartOpen);

  const [query, setQuery] = useState(searchQuery);
  const [isBarFocused, setIsBarFocused] = useState(false);
  const { name: filterName, isOpen: filterOpen, setIsOpen: setFilterOpen } = useOverlayState();
  const [filters, setFilters] = useState<SearchFilterValues>(activeFilters || DEFAULT_FILTERS);
  // The window with the filters grows out of the button of a tablet
  const { width: screenWidth } = useWindowDimensions();
  const [buttonWidth, setButtonWidth] = useState(112);
  const [isButtonAway, setIsButtonAway] = useState(false);

  // Leaving search entirely resets the draft state
  useEffect(() => {
    if (!open && !isSearchMode) {
      setQuery("");
      setFilters(DEFAULT_FILTERS);
    }
  }, [open, isSearchMode]);

  // Declared after the reset: coming back from a restaurant shows the running search again
  useEffect(() => {
    if (activeFilters) setFilters(activeFilters);
  }, [activeFilters, isSearchMode]);

  useEffect(() => setQuery(searchQuery), [searchQuery, isSearchMode]);

  const submit = () => {
    if ((query.trim() || filters.category) && onSearch) onSearch(query.trim(), filters);
  };

  const latestSubmit = useRef(submit);
  latestSubmit.current = submit;
  const stableSubmit = useCallback(() => latestSubmit.current(), []);

  const handleApplyFilter = (next: SearchFilterValues) => {
    setFilters(next);
    setFilterOpen(false);
    onSearch?.(query.trim(), next);
  };

  // The results are shown on Home itself: going to "/home" would only build the whole page again
  const handleReturnHome = () => {
    onClose();
    onReturnHome?.();
  };

  const filterButton = (
    <WideButton icon={Filter} label="Filters" onPress={() => setFilterOpen(true)} count={countFilters(filters)} />
  );

  const field = (
    <View className="flex-1">
      <FocusRing isFocused={isBarFocused} radius={24} />
      <View
        className="relative justify-center bg-slate-50 rounded-3xl border-2 border-white overflow-hidden"
        style={{ boxShadow: "inset 0 0 20px rgba(0,0,0,0.09)" }}
      >
        <View className="absolute left-5 z-20">
          <SearchIcon isFocused={isBarFocused} />
        </View>
        {isSearching && (
          <LoopView from={{ translateX: -200 }} to={{ translateX: 500 }} duration={1200} style={styles.sweep}>
            <View className="flex-1 bg-gray-400/20" />
          </LoopView>
        )}
        <TextInput
          value={query}
          onChangeText={setQuery}
          onSubmitEditing={submit}
          returnKeyType="search"
          placeholder="Search dishes, places..."
          onFocus={() => setIsBarFocused(true)}
          onBlur={() => setIsBarFocused(false)}
          placeholderTextColor="#9CA3AF"
          className={`py-0 pl-14 pr-12 text-[15px] font-semibold tracking-tight text-[#1A1A1A] ${isTablet ? "h-12" : "h-[60px]"}`}
        />
        {query ? (
          <Pressable
            onPress={() => {
              setQuery("");
              onSearch?.("");
            }}
            className="absolute right-3 w-8 h-8 rounded-xl bg-gray-200/50 items-center justify-center z-20"
          >
            <X size={16} color="#6B7280" />
          </Pressable>
        ) : null}
      </View>
    </View>
  );

  return (
    <>
      {/* 1. Full overlay with quick tags */}
      <Overlay visible={isStartOpen} name={SEARCH_OVERLAY} keepMounted={isPrepared} onRequestClose={onClose}>
        <SearchStart
          query={query}
          onChangeQuery={setQuery}
          isSearching={isSearching}
          onSubmit={stableSubmit}
          onSearch={onSearch}
          onClose={onClose}
        />
      </Overlay>

      {/* 2. Compact bar + bottom actions while browsing results */}
      <AnimatePresence>
        {isSearchMode && (
          <>
            <MotiView
              key="search-bar"
              from={{ opacity: 0, translateY: -20 }}
              animate={{ opacity: 1, translateY: isSearchBarCompact ? -140 : 0 }}
              exit={{ opacity: 0 }}
              transition={{ type: "timing", duration: 300 }}
              className="absolute top-0 inset-x-0 z-[50]"
              style={
                isTablet ? { top: insets.top, height: TABLET_HEADER, ...WIDE_BAR, justifyContent: "center" } : undefined
              }
            >
              {isTablet ? (
                <View className="flex-row items-center gap-3">
                  {field}
                  <View
                    style={{ opacity: isButtonAway ? 0 : 1 }}
                    onLayout={(e) => setButtonWidth(e.nativeEvent.layout.width)}
                  >
                    {filterButton}
                  </View>
                </View>
              ) : (
                <FadeMask>
                  <View
                    className="bg-[#F7F7F7]/95 px-2 pb-4 border-b border-gray-200/50"
                    style={{ paddingTop: insets.top + 12 }}
                  >
                    <View className="flex-row">{field}</View>
                  </View>
                </FadeMask>
              )}
            </MotiView>

            {!isCartOpen && !isTablet && (
              <MotiView
                key="search-actions"
                from={{ translateY: 100, opacity: 0 }}
                animate={{ translateY: isSearchBarCompact ? 200 : 0, opacity: isSearchBarCompact ? 0 : 1 }}
                exit={{ translateY: 100, opacity: 0 }}
                transition={{ type: "spring", damping: 20 }}
                className="absolute left-2 right-2 z-[50] items-center"
                style={{ bottom: Math.max(insets.bottom, 8) }}
                pointerEvents="box-none"
              >
                <View className="flex-row items-center gap-2" pointerEvents="box-none">
                  <GlassBar className="flex-row items-center gap-3 px-3 py-3">
                    <Pressable
                      onPress={() => setFilterOpen(true)}
                      className="items-center justify-center w-[72px] h-14 rounded-2xl gap-1 active:scale-[0.94]"
                      pressSpring={TAP_SPRING}
                    >
                      <Filter size={22} color="#6B7280" strokeWidth={2.5} />
                      <Text className="text-[11px] font-bold text-gray-500">Filters</Text>
                    </Pressable>

                    <Pressable
                      onPress={handleReturnHome}
                      className="items-center justify-center w-14 h-14 rounded-full bg-black mx-1 active:scale-[0.94]"
                      pressSpring={TAP_SPRING}
                      style={HOME_SHADOW}
                    >
                      <Home size={24} color="#fff" strokeWidth={2.5} />
                    </Pressable>

                    <Pressable
                      onPress={onOpenCart}
                      className="items-center justify-center w-[72px] h-14 rounded-2xl gap-1 active:scale-[0.94]"
                      pressSpring={TAP_SPRING}
                    >
                      <View>
                        <ShoppingCart size={22} color="#6B7280" strokeWidth={2.5} />
                        {totalItems > 0 && (
                          <View className="absolute -top-1.5 -right-2 min-w-[16px] h-[16px] px-1 rounded-full bg-primary items-center justify-center border border-white">
                            <Text className="text-[9px] text-black font-bold">{totalItems}</Text>
                          </View>
                        )}
                      </View>
                      <Text className="text-[11px] font-bold text-gray-500">Cart</Text>
                    </Pressable>
                  </GlassBar>
                </View>
              </MotiView>
            )}
          </>
        )}
      </AnimatePresence>

      <FilterModal
        open={filterOpen}
        name={filterName}
        onClose={() => setFilterOpen(false)}
        filters={filters}
        onApply={handleApplyFilter}
        keepMounted={isFilterPrepared}
        button={{
          box: [
            screenWidth - WIDE_BAR.right - buttonWidth,
            insets.top + (TABLET_HEADER - BUTTON.height) / 2,
            buttonWidth,
            BUTTON.height,
            BUTTON.radius,
          ],
          face: filterButton,
          isAway: isButtonAway,
          setIsAway: setIsButtonAway,
        }}
      />
    </>
  );
}

const styles = StyleSheet.create({
  sweep: { position: "absolute", top: 0, bottom: 0, left: 0, width: "50%" },
});

/** The shell renders on every page change; without `memo` this would be built again each time. */
export default React.memo(SearchOverlay);
