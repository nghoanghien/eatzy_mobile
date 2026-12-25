import React, { useEffect, useState } from "react";
import { Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { Flame, MapPin, Sparkles, Star, Tag, X, type LucideIcon } from "@repo/ui";
import { formatVnd } from "@repo/lib";
import { AppModal } from "@/components/ui/AppModal";
import { sileo } from "@/components/DynamicIslandToast";
import { useRestaurantTypes } from "@/features/restaurant/hooks/useRestaurantTypes";
import PriceRangeSlider from "./PriceRangeSlider";

export interface SearchFilterValues {
  minPrice: number;
  maxPrice: number;
  sort: string;
  category: string | null;
}

interface FilterModalProps {
  open: boolean;
  onClose: () => void;
  filters: SearchFilterValues;
  onApply: (filters: SearchFilterValues) => void;
}

const MIN_PRICE = 0;
const MAX_PRICE = 500000; // 500k for a food app
const DEFAULTS: SearchFilterValues = { minPrice: MIN_PRICE, maxPrice: MAX_PRICE, sort: "recommended", category: null };

const SORT_OPTIONS: { id: string; label: string; icon: LucideIcon }[] = [
  { id: "recommended", label: "Recommended", icon: Sparkles },
  { id: "cheapest", label: "Cheapest", icon: Tag },
  { id: "bestseller", label: "Bestseller", icon: Flame },
  { id: "nearest", label: "Nearest", icon: MapPin },
  { id: "rating", label: "Top Rated", icon: Star },
];

const HISTOGRAM_DATA = [10, 25, 15, 30, 45, 60, 80, 50, 40, 70, 65, 55, 45, 35, 25, 15, 10, 20, 30, 40, 50, 45, 35, 25, 15];

/** Search filters sheet: price range, sort order and category. */
export default function FilterModal({ open, onClose, filters, onApply }: FilterModalProps) {
  const [priceRange, setPriceRange] = useState<[number, number]>([filters.minPrice || MIN_PRICE, filters.maxPrice || MAX_PRICE]);
  const [sort, setSort] = useState(filters.sort || "recommended");
  const [category, setCategory] = useState<string | null>(filters.category);
  const { data: categories = [] } = useRestaurantTypes();

  // Re-seed from the applied filters every time the sheet opens
  useEffect(() => {
    if (!open) return;
    setPriceRange([filters.minPrice || MIN_PRICE, filters.maxPrice || MAX_PRICE]);
    setSort(filters.sort || "recommended");
    setCategory(filters.category);
  }, [open, filters]);

  const setBound = (index: 0 | 1, text: string) => {
    const n = parseInt(text.replace(/\D/g, ""), 10);
    if (Number.isNaN(n)) return;
    setPriceRange((prev) => {
      const next: [number, number] = [prev[0], prev[1]];
      next[index] = Math.min(Math.max(n, MIN_PRICE), MAX_PRICE);
      if (index === 0 && next[0] > next[1]) next[1] = next[0];
      if (index === 1 && next[1] < next[0]) next[0] = next[1];
      return next;
    });
  };

  const isDefault =
    priceRange[0] === MIN_PRICE && priceRange[1] === MAX_PRICE && sort === "recommended" && category === null;
  const isUnchanged =
    priceRange[0] === (filters.minPrice || MIN_PRICE) &&
    priceRange[1] === (filters.maxPrice || MAX_PRICE) &&
    sort === filters.sort &&
    category === filters.category;

  const handleReset = () => {
    setPriceRange([MIN_PRICE, MAX_PRICE]);
    setSort("recommended");
    setCategory(null);
    sileo.info({ title: "Default Filters", description: "Filters have been reset to default." });
  };

  const handleApply = () => {
    if (isUnchanged) {
      sileo.info({ title: "No changes", description: "Filter criteria remain unchanged." });
      return;
    }
    onApply({ minPrice: priceRange[0], maxPrice: priceRange[1], sort, category });
  };

  return (
    <AppModal visible={open} onClose={onClose} height="88%">
      <View className="bg-white px-6 py-5 border-b border-gray-100 flex-row items-center justify-between">
        <Text className="text-2xl font-anton font-bold uppercase text-[#1A1A1A]">Filters</Text>
        <Pressable onPress={onClose} className="w-10 h-10 rounded-full bg-gray-100 items-center justify-center">
          <X size={20} color="#4B5563" />
        </Pressable>
      </View>

      <ScrollView className="flex-1" contentContainerStyle={{ padding: 20, gap: 28 }} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        {/* Price range */}
        <View>
          <Text className="text-xl font-bold mb-1">Price Range</Text>
          <Text className="text-gray-500 text-sm mb-5">Food/Drink Price (VND)</Text>
          <PriceRangeSlider min={MIN_PRICE} max={MAX_PRICE} value={priceRange} onChange={setPriceRange} histogram={HISTOGRAM_DATA} />
          <View className="flex-row items-center gap-3 mt-5">
            {[0, 1].map((i) => (
              <View key={i} className="flex-1 bg-white rounded-2xl border border-gray-200 px-4 py-2">
                <Text className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">{i === 0 ? "Minimum" : "Maximum"}</Text>
                <TextInput
                  value={String(priceRange[i])}
                  onChangeText={(t) => setBound(i as 0 | 1, t)}
                  keyboardType="number-pad"
                  className="text-base font-bold text-[#1A1A1A] py-1"
                />
                <Text className="text-[10px] text-gray-400">{formatVnd(priceRange[i])}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* Sort */}
        <View>
          <Text className="text-xl font-bold mb-4">Sort By</Text>
          <View className="flex-row flex-wrap gap-2.5">
            {SORT_OPTIONS.map((opt) => {
              const active = sort === opt.id;
              const Icon = opt.icon;
              return (
                <Pressable
                  key={opt.id}
                  onPress={() => setSort(opt.id)}
                  className={`flex-row items-center gap-2 px-4 py-2.5 rounded-2xl border-2 ${
                    active ? "bg-[#1A1A1A] border-[#1A1A1A]" : "bg-white border-gray-100"
                  }`}
                >
                  <Icon size={16} color={active ? "#fff" : "#6B7280"} />
                  <Text className={`text-sm font-bold ${active ? "text-white" : "text-gray-600"}`}>{opt.label}</Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* Categories */}
        {categories.length > 0 && (
          <View>
            <Text className="text-xl font-bold mb-4">Categories</Text>
            <View className="flex-row flex-wrap gap-2.5">
              {categories.map((cat) => {
                const active = category === String(cat.id);
                return (
                  <Pressable
                    key={cat.id}
                    onPress={() => setCategory(active ? null : String(cat.id))}
                    className={`px-4 py-2.5 rounded-2xl border-2 ${active ? "bg-primary border-primary" : "bg-white border-gray-100"}`}
                  >
                    <Text className={`text-sm font-bold ${active ? "text-[#154D1B]" : "text-gray-600"}`}>{cat.name}</Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        )}
      </ScrollView>

      <View className="bg-white p-4 border-t border-gray-100 flex-row gap-3">
        <Pressable
          onPress={handleReset}
          disabled={isDefault}
          className="h-14 px-6 rounded-[20px] bg-gray-100 items-center justify-center active:scale-95"
          style={{ opacity: isDefault ? 0.5 : 1 }}
        >
          <Text className="text-base font-bold text-gray-600">Reset</Text>
        </Pressable>
        <Pressable onPress={handleApply} className="flex-1 h-14 rounded-[20px] bg-[#1A1A1A] items-center justify-center active:scale-[0.98]">
          <Text className="text-white font-bold text-base">Apply filters</Text>
        </Pressable>
      </View>
    </AppModal>
  );
}
