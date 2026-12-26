import React, { useEffect, useState } from "react";
import { ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  Check,
  Flame,
  MapPin,
  Overlay,
  OverlayBackdrop,
  OverlayPanel,
  SlidersHorizontal,
  Sparkles,
  Star,
  Tag,
  X,
  type LucideIcon,
  Pressable,
} from "@repo/ui";
import { sileo } from "@/components/DynamicIslandToast";
import { useRestaurantTypes } from "@/features/restaurant/hooks/useRestaurantTypes";
import PriceRangeFilter from "./PriceRangeFilter";

export interface SearchFilterValues {
  minPrice: number;
  maxPrice: number;
  sort: string;
  category: string | null;
}

interface FilterModalProps {
  open: boolean;
  /** From `useOverlayState`, so that the sheet moves at the tap. */
  name?: string;
  onClose: () => void;
  filters: SearchFilterValues;
  onApply: (filters: SearchFilterValues) => void;
}

const MIN_PRICE = 0;
const MAX_PRICE = 500000; // 500k for a food app
const FULL_RANGE: [number, number] = [MIN_PRICE, MAX_PRICE];

const SORT_OPTIONS: { id: string; label: string; icon: LucideIcon }[] = [
  { id: "recommended", label: "Recommended", icon: Sparkles },
  { id: "cheapest", label: "Cheapest", icon: Tag },
  { id: "bestseller", label: "Bestseller", icon: Flame },
  { id: "nearest", label: "Nearest", icon: MapPin },
  { id: "rating", label: "Top Rated", icon: Star },
];

const rangeOf = (f: SearchFilterValues): [number, number] => [f.minPrice || MIN_PRICE, f.maxPrice || MAX_PRICE];

/** Search filters sheet: price range, sort order and category. */
export default function FilterModal({ open, name, onClose, filters, onApply }: FilterModalProps) {
  const insets = useSafeAreaInsets();
  const [priceRange, setPriceRange] = useState(() => rangeOf(filters));
  const [sort, setSort] = useState(filters.sort || "recommended");
  const [category, setCategory] = useState<string | null>(filters.category);
  const { data: categories = [] } = useRestaurantTypes();

  // Re-seed from the applied filters every time the sheet opens
  useEffect(() => {
    if (!open) return;
    setPriceRange(rangeOf(filters));
    setSort(filters.sort || "recommended");
    setCategory(filters.category);
  }, [open, filters]);

  const handleClear = () => {
    const isDefault =
      priceRange[0] === MIN_PRICE && priceRange[1] === MAX_PRICE && sort === "recommended" && category === null;
    if (isDefault) {
      sileo.info({ title: "Default Filters", description: "Filters have been reset to default." });
      return;
    }
    setPriceRange(FULL_RANGE);
    setSort("recommended");
    setCategory(null);
  };

  const handleApply = () => {
    const [appliedMin, appliedMax] = rangeOf(filters);
    const isUnchanged =
      priceRange[0] === appliedMin &&
      priceRange[1] === appliedMax &&
      sort === (filters.sort || "recommended") &&
      category === filters.category;
    if (isUnchanged) {
      sileo.info({ title: "No changes", description: "Filter criteria remain unchanged." });
      onClose();
      return;
    }
    onApply({ minPrice: priceRange[0], maxPrice: priceRange[1], sort, category });
  };

  return (
    <Overlay visible={open} name={name} animationType="panel" onRequestClose={onClose}>
      <View className="flex-1 justify-end">
        <OverlayBackdrop className="bg-black/60" onPress={onClose} />
        <OverlayPanel
          damping={18}
          className="bg-white rounded-t-[32px] overflow-hidden"
          style={{ maxHeight: "92%", paddingBottom: insets.bottom }}
        >
          <View className="flex-row items-center justify-between p-4 border-b border-gray-100">
            <View className="flex-row items-center gap-2">
              <SlidersHorizontal size={20} color="#1A1A1A" />
              <Text className="text-xl font-bold font-anton uppercase tracking-wide text-[#1A1A1A]">Filters</Text>
            </View>
            <Pressable
              onPress={onClose}
              accessibilityRole="button"
              accessibilityLabel="Close filters"
              className="w-10 h-10 rounded-full bg-gray-100 items-center justify-center active:bg-gray-200"
            >
              <X size={20} color="#6B7280" />
            </Pressable>
          </View>

          <ScrollView
            className="flex-shrink"
            contentContainerStyle={{ padding: 16, gap: 24 }}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            <View>
              <Text className="text-xl font-bold text-[#1A1A1A] mb-2">Price Range</Text>
              <Text className="text-gray-500 text-sm mb-6">Food/Drink Price (VND)</Text>
              <PriceRangeFilter
                min={MIN_PRICE}
                max={MAX_PRICE}
                step={10000}
                value={priceRange}
                onChange={setPriceRange}
              />
            </View>

            <View>
              <Text className="text-xl font-bold text-[#1A1A1A] mb-6">Sort By</Text>
              <View className="flex-row flex-wrap justify-between gap-y-1">
                {SORT_OPTIONS.map((opt) => (
                  <SortOption key={opt.id} {...opt} isOn={sort === opt.id} onPress={() => setSort(opt.id)} />
                ))}
              </View>
            </View>

            {categories.length > 0 && (
              <View>
                <Text className="text-xl font-bold text-[#1A1A1A] mb-4">Categories</Text>
                <View className="flex-row flex-wrap gap-2.5">
                  {categories.map((cat) => {
                    const isOn = category === String(cat.id);
                    return (
                      <Pressable
                        key={cat.id}
                        sound="tap"
                        onPress={() => setCategory(isOn ? null : String(cat.id))}
                        className={`px-5 py-2.5 rounded-2xl border ${
                          isOn ? "bg-primary border-primary" : "bg-white border-gray-200 active:bg-gray-50"
                        }`}
                        style={
                          isOn
                            ? { boxShadow: "0 8px 20px rgba(120,200,65,0.2)", transform: [{ translateY: -2 }] }
                            : undefined
                        }
                      >
                        <Text
                          className={`text-[14px] leading-[21px] font-bold ${isOn ? "text-white" : "text-gray-500"}`}
                        >
                          {cat.name}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            )}
          </ScrollView>

          <View className="p-4 border-t border-gray-100 bg-white flex-row items-center justify-between">
            <Pressable onPress={handleClear} className="px-4 py-2 rounded-xl active:scale-95 active:bg-gray-100">
              <Text className="text-base font-medium text-gray-600">Clear Filters</Text>
            </Pressable>
            <Pressable
              onPress={handleApply}
              className="px-8 py-3 bg-primary rounded-2xl active:scale-95"
              style={{ boxShadow: "0 10px 15px -3px rgba(120,200,65,0.3), 0 4px 6px -4px rgba(120,200,65,0.3)" }}
            >
              <Text className="text-base text-white font-bold">Apply</Text>
            </Pressable>
          </View>
        </OverlayPanel>
      </View>
    </Overlay>
  );
}

function SortOption({
  label,
  icon: Icon,
  isOn,
  onPress,
}: {
  label: string;
  icon: LucideIcon;
  isOn: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      sound="tap"
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ checked: isOn }}
      className={`p-2 rounded-[20px] border-2 flex-row items-center gap-2 ${
        isOn ? "bg-lime-50 border-lime-100" : "bg-white border-gray-50 active:bg-gray-50"
      }`}
      style={{ width: "49.4%" }}
    >
      <View className={`w-8 h-8 rounded-[12px] items-center justify-center ${isOn ? "bg-lime-200" : "bg-gray-50"}`}>
        <Icon size={16} color={isOn ? "#4D7C0F" : "#9CA3AF"} strokeWidth={2.5} />
      </View>
      <Text
        numberOfLines={1}
        className={`flex-1 text-[14px] leading-[17.5px] font-bold tracking-tight ${isOn ? "text-[#1A1A1A]" : "text-gray-500"}`}
      >
        {label}
      </Text>
      <View
        className={`w-5 h-5 rounded-full items-center justify-center ${isOn ? "bg-lime-500" : "bg-gray-100 scale-90"}`}
      >
        {isOn ? <Check size={12} color="#FFFFFF" strokeWidth={4} /> : null}
      </View>
    </Pressable>
  );
}
