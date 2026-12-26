import React, { useEffect, useState } from "react";
import { StyleSheet, Text, TextInput, View, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  AnimatePresence,
  ArrowLeft,
  Filter,
  Glass,
  Home,
  MotiView,
  Search,
  ShoppingCart,
  X,
  Overlay,
  Pressable,
  useOverlayState,
} from "@repo/ui";
import { useCart } from "@/features/cart/hooks/useCart";
import { useMobileBackHandler } from "@/hooks/useMobileBackHandler";
import { useUIStore } from "@/store/uiStore";
import { FadeMask } from "@/components/ui/FadeMask";
import { PhotoBackdrop } from "@/components/ui/PhotoBackdrop";
import FilterModal, { type SearchFilterValues } from "./FilterModal";
import { FocusRing } from "@/components/ui/FocusRing";
import { SearchIcon } from "@/components/ui/SearchField";
import { GlassBar } from "@/components/ui/GlassBar";
import { LoopView } from "@/components/ui/LoopView";

interface SearchOverlayProps {
  open: boolean;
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
  /** Shows a round back button beside the bottom bar. */
  onBack?: () => void;
  onOpenCart?: () => void;
}

const TAP_SPRING = { stiffness: 180, damping: 10 };
/** Tailwind `shadow-xl` */
const HOME_SHADOW = { boxShadow: "0 20px 25px -5px rgba(0,0,0,0.1), 0 8px 10px -6px rgba(0,0,0,0.1)" };
const QUICK_SEARCH_TAGS = ["Cơm", "Phở/Bún", "Trà sữa", "Cà phê", "Ăn vặt", "Healthy"];
const DEFAULT_FILTERS: SearchFilterValues = { minPrice: 0, maxPrice: 500000, sort: "recommended", category: null };

/**
 * Two states, like the web component:
 *  1. `open && !isSearchMode` → dimmed overlay with the big search field + quick tags.
 *  2. `isSearchMode` → compact search bar docked to the top of the results, plus a bottom
 *     bar with Filters · Home · Cart.
 */
function SearchOverlay({
  open,
  onClose,
  onSearch,
  isSearchMode = false,
  isSearchBarCompact = false,
  isSearching = false,
  searchQuery = "",
  activeFilters,
  onReturnHome,
  onBack,
  onOpenCart,
}: SearchOverlayProps) {
  useMobileBackHandler(open, onClose);
  const insets = useSafeAreaInsets();
  const { width: screenWidth, height: screenHeight } = useWindowDimensions();
  const { totalItems } = useCart();
  const isCartOpen = useUIStore((s) => s.isCartOpen);

  const [query, setQuery] = useState(searchQuery);
  const [isBarFocused, setIsBarFocused] = useState(false);
  const { name: filterName, isOpen: filterOpen, setIsOpen: setFilterOpen } = useOverlayState();
  const [filters, setFilters] = useState<SearchFilterValues>(activeFilters || DEFAULT_FILTERS);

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

  return (
    <>
      {/* 1. Full overlay with quick tags */}
      <Overlay visible={open && !isSearchMode} onRequestClose={onClose}>
        <PhotoBackdrop />
        <Pressable className="flex-1" onPress={onClose}>
          <Pressable>
            {/* Grows out of the header search icon (web: shared `layoutId="search-bar"` morph) */}
            <MotiView
              from={{ opacity: 0, scale: 0.2, translateX: screenWidth / 2 - 40, translateY: -58 }}
              animate={{ opacity: 1, scale: 1, translateX: 0, translateY: 0 }}
              transition={{ type: "spring", damping: 18, stiffness: 150 }}
              className="mx-4"
              style={{ marginTop: insets.top + (screenHeight - insets.top) * 0.16 }}
            >
              <Glass className="flex-row items-center gap-3 px-5 h-16 rounded-[28px] bg-white/10 backdrop-blur-xl border border-white/20 overflow-hidden">
                {isSearching && (
                  <LoopView from={{ translateX: -200 }} to={{ translateX: 400 }} duration={1500} style={styles.sweep}>
                    <View className="flex-1 bg-white/20" />
                  </LoopView>
                )}
                <Search size={24} color="#fff" />
                <TextInput
                  autoFocus
                  value={query}
                  onChangeText={setQuery}
                  onSubmitEditing={submit}
                  returnKeyType="search"
                  placeholder="Search dishes, restaurants..."
                  placeholderTextColor="rgba(255,255,255,0.6)"
                  className="flex-1 text-white text-xl font-semibold font-anton min-w-0"
                />
                <Pressable
                  onPress={onClose}
                  className="w-10 h-10 rounded-full bg-white/10 border border-white/20 items-center justify-center"
                >
                  <X size={20} color="#fff" />
                </Pressable>
              </Glass>
            </MotiView>

            <View
              className="flex-row flex-wrap gap-2 justify-center px-4"
              style={{ marginTop: (screenHeight - insets.top) * 0.12 - 64 }}
            >
              {QUICK_SEARCH_TAGS.map((tag, index) => (
                <MotiView
                  key={tag}
                  from={{ opacity: 0, scale: 0.8, translateY: 10 }}
                  animate={{ opacity: 1, scale: 1, translateY: 0 }}
                  transition={{ type: "spring", delay: 150 + index * 50, damping: 12, stiffness: 150 }}
                >
                  <Pressable
                    onPress={() => {
                      setQuery(tag);
                      onSearch?.(tag);
                    }}
                    className="px-4 py-2 rounded-2xl bg-white/10 border border-white/20 active:scale-95"
                  >
                    <Text className="text-white/90 text-sm font-medium">{tag}</Text>
                  </Pressable>
                </MotiView>
              ))}
            </View>
          </Pressable>
        </Pressable>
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
            >
              <FadeMask>
                <View
                  className="bg-[#F7F7F7]/95 px-2 pb-4 border-b border-gray-200/50"
                  style={{ paddingTop: insets.top + 12 }}
                >
                  <View>
                    <FocusRing isFocused={isBarFocused} radius={24} />
                    <View
                      className="relative justify-center bg-slate-50 rounded-3xl border-2 border-white overflow-hidden"
                      style={{ boxShadow: "inset 0 0 20px rgba(0,0,0,0.09)" }}
                    >
                      <View className="absolute left-5 z-20">
                        <SearchIcon isFocused={isBarFocused} />
                      </View>
                      {isSearching && (
                        <LoopView
                          from={{ translateX: -200 }}
                          to={{ translateX: 500 }}
                          duration={1200}
                          style={styles.sweep}
                        >
                          <View className="flex-1 bg-gray-400/20" />
                        </LoopView>
                      )}
                      <TextInput
                        value={query}
                        onChangeText={setQuery}
                        onSubmitEditing={submit}
                        returnKeyType="search"
                        placeholder="Search dishes, restaurants..."
                        onFocus={() => setIsBarFocused(true)}
                        onBlur={() => setIsBarFocused(false)}
                        placeholderTextColor="#D1D5DB"
                        className="py-4 pl-14 pr-12 text-lg font-bold font-anton text-gray-900"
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
                </View>
              </FadeMask>
            </MotiView>

            {!isCartOpen && (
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
                  {onBack && (
                    <GlassBar round className="px-3 py-3">
                      <Pressable
                        onPress={onBack}
                        pressSpring={TAP_SPRING}
                        accessibilityLabel="Back"
                        className="items-center justify-center w-14 h-14 rounded-full active:scale-[0.94]"
                      >
                        <ArrowLeft size={24} color="#6B7280" strokeWidth={2.5} />
                      </Pressable>
                    </GlassBar>
                  )}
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
      />
    </>
  );
}

const styles = StyleSheet.create({
  sweep: { position: "absolute", top: 0, bottom: 0, left: 0, width: "50%" },
});

/** The shell renders on every page change; without `memo` this would be built again each time. */
export default React.memo(SearchOverlay);
