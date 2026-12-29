import React, { memo, type ComponentType, type ReactNode } from "react";
import { ScrollView, Text, View } from "react-native";
import type { OptionChoice, OptionGroup } from "@repo/types";
import { formatVnd } from "@repo/lib";
import { TwoColumns, useIsTablet, webTiming } from "@repo/app-ui";
import { AlertCircle, AnimatePresence, Check, ChefHat, MotiView, Pressable, Users, Utensils } from "@repo/ui";

// Each part of the dish drawer renders by itself. With all of them in one component, a tap on an option rendered every
// option there is before the one under the finger became green.

export const NONE: ReadonlySet<string> = new Set();
export type Chosen = Record<string, ReadonlySet<string>>;

const priceOf = (option: { price?: number | string | null }) => Number(option.price || 0);

const OptionList = ({ children }: { children: ReactNode }) => <View className="p-4 pt-0 gap-1.5">{children}</View>;
const OptionPairs = ({ children }: { children: ReactNode }) => (
  <View className="p-4 pt-0">
    <TwoColumns gap={12}>{children}</TwoColumns>
  </View>
);

interface OptionRowProps {
  groupId: string;
  option: OptionChoice;
  isActive: boolean;
  isDisabled: boolean;
  onToggle: (groupId: string, optionId: string) => void;
}

const OptionRow = memo(function OptionRow({ groupId, option, isActive, isDisabled, onToggle }: OptionRowProps) {
  const isTablet = useIsTablet();
  const price = priceOf(option);
  return (
    <Pressable
      sound="tap"
      onPress={() => onToggle(groupId, option.id)}
      disabled={isDisabled}
      className={`flex-row items-center border-2 ${isTablet ? "gap-3 rounded-[28px] p-2.5" : "gap-3 p-2 rounded-[24px]"} ${
        isActive ? "bg-lime-50 border-lime-100" : "bg-white border-gray-50"
      }`}
      style={{ opacity: isDisabled ? 0.4 : 1 }}
    >
      <View
        className={`items-center justify-center ${isTablet ? "h-11 w-11 rounded-[18px]" : "w-9 h-9 rounded-[14px]"} ${isActive ? "bg-lime-200" : "bg-gray-50"}`}
      >
        <Utensils size={18} color={isActive ? "#4D7C0F" : "#9CA3AF"} strokeWidth={2.2} />
      </View>
      <View className="flex-1 min-w-0">
        <Text
          className={`${isTablet ? "text-[15px]" : "text-sm"} font-bold tracking-tight ${isActive ? "text-[#1A1A1A]" : "text-gray-500"}`}
        >
          {String(option.name || "")}
        </Text>
        <Text
          className={`font-semibold ${isTablet ? "text-[13px]" : price === 0 ? "text-[9px]" : "text-[11px]"} ${isActive ? "text-lime-600/80" : "text-gray-400"}`}
        >
          {option.isAvailable === false ? "Unavailable" : price === 0 ? "Free" : `+ ${formatVnd(price)}`}
        </Text>
      </View>
      <MotiView
        animate={{ scale: isActive ? 1 : 0.9, backgroundColor: isActive ? "#84CC16" : "#F3F4F6" }}
        transition={webTiming(180)}
        className="w-7 h-7 rounded-full items-center justify-center"
      >
        {isActive ? <Check size={14} color="#fff" strokeWidth={4} /> : null}
      </MotiView>
    </Pressable>
  );
});

interface OptionGroupCardProps {
  group: OptionGroup;
  chosen: ReadonlySet<string>;
  /** Two options next to each other. */
  isPaired: boolean;
  onToggle: (groupId: string, optionId: string) => void;
  /** Where it is in the list. */
  onPlace: (groupId: string, y: number) => void;
}

export const OptionGroupCard = memo(function OptionGroupCard({
  group: g,
  chosen,
  isPaired,
  onToggle,
  onPlace,
}: OptionGroupCardProps) {
  const isTablet = useIsTablet();
  const count = chosen.size;
  const isSatisfied = (!g.required || count >= (g.minSelect ?? 1)) && (!g.maxSelect || count <= g.maxSelect);
  const isRequired = g.required || (g.minSelect ?? 0) > 0;
  const isFull = typeof g.maxSelect === "number" && g.maxSelect > 1 && count >= g.maxSelect;
  const Options: ComponentType<{ children: ReactNode }> = isPaired ? OptionPairs : OptionList;
  return (
    <View
      onLayout={(e) => onPlace(g.id, e.nativeEvent.layout.y)}
      className="bg-white rounded-[32px] border border-gray-100/50"
      style={{ boxShadow: "0 4px 20px rgba(0,0,0,0.03)" }}
    >
      <View className={`px-6 flex-row items-center justify-between gap-2 ${isTablet ? "py-5" : "py-4"}`}>
        <View className="flex-row items-center gap-3 flex-1 min-w-0">
          <View
            className={`rounded-full bg-lime-100 items-center justify-center ${isTablet ? "h-12 w-12" : "w-10 h-10"}`}
          >
            <ChefHat size={isTablet ? 24 : 20} color="#65A30D" />
          </View>
          <View className="flex-1 min-w-0">
            <Text numberOfLines={1} className={`font-bold text-[#1A1A1A] ${isTablet ? "text-lg" : "text-base"}`}>
              {String(g.title || "")}
            </Text>
            {(typeof g.minSelect === "number" || typeof g.maxSelect === "number") && (
              <Text numberOfLines={1} className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mt-1">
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
        {(g.options ?? []).map((option) => {
          const isActive = chosen.has(option.id);
          return (
            <OptionRow
              key={option.id}
              groupId={g.id}
              option={option}
              isActive={isActive}
              isDisabled={!isActive && (option.isAvailable === false || isFull)}
              onToggle={onToggle}
            />
          );
        })}
      </Options>
    </View>
  );
});

/** On a phone: the title, each option with the gap below it, and the edges. */
const HEAD = 72;
const ROW = 62;
const EDGES = 12;
const ROWS_SHOWN = 3;

/** As high as the options will be, so that the sheet keeps its height. Plain, since nothing should move but the drawer. */
export function OptionsWaiting({ groups }: { groups: OptionGroup[] }) {
  const isTablet = useIsTablet();
  if (isTablet)
    return (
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
  return (
    <View className="px-4 py-5 gap-5">
      {groups.map((group, at) => {
        const count = group.options?.length ?? 0;
        return (
          <View
            key={group.id}
            className="rounded-[32px] border border-gray-100/50 bg-white"
            style={{ height: HEAD + count * ROW + EDGES }}
          >
            {/* The others are below the edge of the screen */}
            {at < 2 ? (
              <>
                <View className="flex-row items-center gap-3 px-6 py-4">
                  <View className="h-10 w-10 rounded-full bg-gray-100" />
                  <View className="h-3.5 w-36 rounded-md bg-gray-100" />
                </View>
                <View className="gap-1.5 px-4">
                  {Array.from({ length: Math.min(count, ROWS_SHOWN) }, (_, i) => (
                    <View key={i} className="h-14 rounded-[24px] bg-gray-50" />
                  ))}
                </View>
              </>
            ) : null}
          </View>
        );
      })}
    </View>
  );
}

interface GroupTabsProps {
  groups: OptionGroup[];
  chosen: Chosen;
  activeId: string | null;
  onSelect: (groupId: string) => void;
}

export const GroupTabs = memo(function GroupTabs({ groups, chosen, activeId, onSelect }: GroupTabsProps) {
  const isTablet = useIsTablet();
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      className={`border-b-2 border-gray-200 flex-grow-0 ${isTablet ? "" : "mt-4 mx-5"}`}
      contentContainerStyle={{ gap: isTablet ? 24 : 16, paddingHorizontal: 8, paddingTop: 8, paddingBottom: 16 }}
    >
      {groups.map((g) => {
        const count = (chosen[g.id] ?? NONE).size;
        const isUnmet = (g.required || typeof g.minSelect === "number") && count < (g.minSelect ?? 1);
        return (
          <Pressable key={g.id} sound="tap" onPress={() => onSelect(g.id)} className="relative px-3 py-2">
            <Text
              className={`${isTablet ? "text-2xl leading-[36px]" : "text-lg"} font-semibold font-anton ${activeId === g.id ? "text-[#1A1A1A]" : "text-[#555]"}`}
            >
              {String(g.title || "").toUpperCase()}
            </Text>
            {isUnmet && (
              <View className="absolute top-0.5 right-0 w-3 h-3 rounded-full bg-red-500 border border-white" />
            )}
          </Pressable>
        );
      })}
    </ScrollView>
  );
});

interface VariantsProps {
  options: OptionChoice[];
  activeId: string | null;
  /** Of the dish, to which each adds its own. */
  basePrice: number;
  onSelect: (id: string) => void;
}

export const Variants = memo(function Variants({ options, activeId, basePrice, onSelect }: VariantsProps) {
  return (
    <View className="px-5 flex-row flex-wrap gap-3 mb-2">
      {options.map((v) => {
        const isActive = activeId === v.id;
        return (
          <Pressable
            key={v.id}
            sound="tap"
            onPress={() => onSelect(v.id)}
            disabled={v.isAvailable === false}
            style={{ opacity: v.isAvailable === false ? 0.4 : 1 }}
            className={`px-4 py-2.5 rounded-[18px] border-2 items-center min-w-[100px] flex-1 ${
              isActive ? "bg-lime-500 border-lime-400" : "bg-white border-gray-100"
            }`}
          >
            <Text
              className={`text-[12px] uppercase tracking-wider mb-0.5 ${isActive ? "text-white/90 font-bold" : "text-gray-500 font-medium"}`}
            >
              {v.name}
            </Text>
            <Text className={`text-sm font-anton ${isActive ? "text-white" : "text-gray-500"}`}>
              {v.isAvailable === false ? "Unavailable" : formatVnd(basePrice + priceOf(v))}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
});

interface QuantityProps {
  qty: number;
  /** Beside the options on a large tablet, with more room. */
  isBroad: boolean;
  onChange: (next: number) => void;
}

export const Quantity = memo(function Quantity({ qty, isBroad, onChange }: QuantityProps) {
  const isTablet = useIsTablet();
  return (
    <View
      className={`flex-row items-center justify-center bg-gray-200 rounded-[32px] ${isBroad ? "gap-14 self-center px-8 py-4" : isTablet ? "gap-5 px-4 py-4" : "gap-8 px-4 py-3 mx-[52px] mt-5 mb-10"}`}
      style={{ boxShadow: "0 1px 2px rgba(0,0,0,0.05)" }}
    >
      <Pressable onPress={() => onChange(qty - 1)} className="w-8 h-8 items-center justify-center active:scale-90">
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
      <Pressable onPress={() => onChange(qty + 1)} className="w-8 h-8 items-center justify-center active:scale-90">
        <Text className="text-3xl font-bold text-gray-600 leading-9">+</Text>
      </Pressable>
    </View>
  );
});
