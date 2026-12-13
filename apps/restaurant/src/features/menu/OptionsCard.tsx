import React, { useState, type ReactNode } from "react";
import { StyleSheet, Switch, Text, TextInput, View } from "react-native";
import { EmptyState, ShimmerBox } from "@repo/app-ui";
import { Filled, Sortable, moved } from "@repo/app-ui/kit";
import {
  CheckCircle,
  ChefHat,
  ChevronDown,
  DottedText,
  KeyboardAwareScreen,
  MotiView,
  Plus,
  Pressable,
  RefreshCw,
  Trash2,
  X,
} from "@repo/ui";
import { RecipeForm } from "@/features/inventory/RecipeSheet";
import { useStoreOps } from "@/features/inventory/useStoreOps";
import type { GroupDraft, OptionDraft } from "./dishDraft";
import { isMainGroup, newGroup, newOption, priceDigits, withGroup, withMain, withOption } from "./optionDraft";
import type { DishForm } from "./useDishForm";

interface OptionsCardProps {
  form: DishForm;
  /** None for a new dish: it has no recipe yet. */
  dishId?: number;
  onClose: () => void;
}

/** Right of the dish on a tablet: what customers can choose with it, or what goes into it. */
export function OptionsCard({ form, dishId, onClose }: OptionsCardProps) {
  const [isRecipe, setIsRecipe] = useState(false);
  const { draft, set, isChecked } = form;
  const { groups } = draft;
  const [open, setOpen] = useState<ReadonlySet<string>>(new Set());
  const add = () => {
    const group = newGroup();
    setOpen((all) => new Set(all).add(group.key));
    set({ groups: [...groups, group] });
  };
  return (
    <>
      <View className="flex-row items-center gap-3 border-b border-gray-200/70 bg-white/50 px-8 py-6">
        <View className="flex-1">
          <Text className="font-anton text-2xl font-bold uppercase leading-[34px] text-[#1A1A1A]">
            {isRecipe ? "Ingredients" : "Dish options"}
          </Text>
          <Text className="text-xs font-medium text-gray-500">
            {isRecipe ? "What goes into one portion of this dish" : "Manage the groups of choices (size, topping...)"}
          </Text>
          {dishId === undefined ? null : (
            <Pressable
              onPress={() => setIsRecipe(!isRecipe)}
              hitSlop={8}
              accessibilityRole="button"
              className="mt-1.5 self-start active:opacity-60"
            >
              <DottedText className="text-xs font-bold text-primary" dotsClassName="border-primary">
                {isRecipe ? "Back to the options" : "Set the ingredients of this dish"}
              </DottedText>
            </Pressable>
          )}
        </View>
        {isRecipe ? null : (
          <Pressable
            onPress={add}
            accessibilityRole="button"
            className="h-10 flex-row items-center gap-2 rounded-[20px] bg-primary px-5 active:scale-95"
            style={styles.add}
          >
            <Plus size={16} color="#FFFFFF" strokeWidth={2.6} />
            <Text className="text-xs font-bold uppercase text-white">Add group</Text>
          </Pressable>
        )}
        <Pressable
          onPress={onClose}
          hitSlop={4}
          accessibilityRole="button"
          accessibilityLabel="Close"
          className="h-10 w-10 items-center justify-center rounded-full border border-gray-200 bg-white active:scale-95"
        >
          <X size={20} color="#4B5563" />
        </Pressable>
      </View>
      {isRecipe && dishId !== undefined ? (
        <Recipe dishId={dishId} onSaved={() => setIsRecipe(false)} />
      ) : (
        <KeyboardAwareScreen safeBottom={false} bottomOffset={48} contentContainerStyle={styles.groups}>
          <Filled waiting={<Waiting />}>
            {groups.length === 0 ? (
              <View className="h-40 items-center justify-center rounded-[32px] border-2 border-dashed border-gray-200">
                <Text className="text-sm font-bold text-gray-400">No option groups yet</Text>
                <Text className="mt-1 text-xs text-gray-400">Press “Add group” to start</Text>
              </View>
            ) : null}
            <Sortable
              items={groups}
              keyOf={(group) => group.key}
              gap={24}
              onMove={(from, to) => set({ groups: moved(groups, from, to) })}
            >
              {(group, _, handle) => (
                <Group
                  group={group}
                  handle={handle}
                  isOpen={open.has(group.key)}
                  isChecked={isChecked}
                  onToggle={() =>
                    setOpen((all) => {
                      const next = new Set(all);
                      if (!next.delete(group.key)) next.add(group.key);
                      return next;
                    })
                  }
                  onMain={() => set({ groups: withMain(groups, group.key) })}
                  onChange={(next) => set({ groups: withGroup(groups, group.key, next) })}
                  onRemove={() => set({ groups: groups.filter(({ key }) => key !== group.key) })}
                />
              )}
            </Sortable>
          </Filled>
        </KeyboardAwareScreen>
      )}
    </>
  );
}

function Recipe({ dishId, onSaved }: { dishId: number; onSaved: () => void }) {
  const ops = useStoreOps(true);
  const meal = ops.meals.find(({ id }) => id === dishId);
  if (ops.isError)
    return (
      <EmptyState
        className="py-16"
        icon={RefreshCw}
        title="Could not load the data"
        description="Check your connection and try again."
        buttonText="Try again"
        onButtonPress={() => void ops.refresh()}
      />
    );
  if (ops.isLoading)
    return (
      <View style={styles.groups}>
        <Waiting />
      </View>
    );
  if (!meal)
    return (
      <EmptyState
        className="py-16"
        icon={ChefHat}
        title="Not in the kitchen yet"
        description="This dish has no recipe to fill in."
      />
    );
  return (
    <RecipeForm meal={meal} ops={ops} onSaved={onSaved}>
      {(fields, button) => (
        <>
          <KeyboardAwareScreen safeBottom={false} bottomOffset={72} contentContainerStyle={styles.recipe}>
            {fields}
          </KeyboardAwareScreen>
          <View className="flex-row border-t border-gray-200/60 px-8 pb-8 pt-4">{button}</View>
        </>
      )}
    </RecipeForm>
  );
}

const Waiting = () => (
  <>
    {[0, 1, 2].map((i) => (
      <View key={i} className="h-[112px] rounded-[32px] border border-gray-200 bg-white p-4">
        <ShimmerBox tone="gray100" className="h-6 w-1/2 rounded-md" />
        <View className="flex-1" />
        <ShimmerBox tone="gray100" className="h-8 w-full rounded-2xl" />
      </View>
    ))}
  </>
);

interface GroupProps {
  group: GroupDraft;
  handle: ReactNode;
  isOpen: boolean;
  /** Marks the names that are missing. */
  isChecked: boolean;
  onToggle: () => void;
  onMain: () => void;
  onChange: (next: Partial<GroupDraft>) => void;
  onRemove: () => void;
}

function Group({ group, handle, isOpen, isChecked, onToggle, onMain, onChange, onRemove }: GroupProps) {
  const isMain = isMainGroup(group);
  const { options } = group;
  const change = (key: string, next: Partial<OptionDraft>) => onChange({ options: withOption(options, key, next) });
  return (
    <View
      className={`overflow-hidden rounded-[32px] ${isMain ? "border-2 border-primary bg-lime-50" : "border border-gray-200 bg-white"}`}
      style={styles.group}
    >
      <View className={`gap-3 p-4 ${isMain ? "bg-primary/10" : "bg-gray-50/50"}`}>
        <View className="flex-row items-center gap-2">
          {handle}
          {isMain ? (
            <View className="rounded-full bg-primary px-2.5 py-0.5">
              <Text className="text-[10px] font-bold uppercase text-white">Main variant</Text>
            </View>
          ) : null}
          <TextInput
            value={group.name}
            onChangeText={(name) => onChange({ name })}
            placeholder="Name of the group..."
            placeholderTextColor={isChecked ? "#F87171" : "#9CA3AF"}
            accessibilityLabel="Name of the group"
            className={`h-10 flex-1 text-lg font-bold ${isMain ? "text-primary" : "text-[#1A1A1A]"}`}
            style={styles.flat}
          />
          <Pressable
            onPress={onRemove}
            hitSlop={4}
            accessibilityRole="button"
            accessibilityLabel={`Delete ${group.name || "the group"}`}
            className="h-9 w-9 items-center justify-center rounded-full active:bg-red-50"
          >
            <Trash2 size={18} color="#9CA3AF" />
          </Pressable>
          <Pressable
            onPress={onToggle}
            hitSlop={4}
            accessibilityRole="button"
            accessibilityLabel={isOpen ? "Close" : "Open"}
            accessibilityState={{ expanded: isOpen }}
            className="h-9 w-9 items-center justify-center rounded-full active:bg-gray-200"
          >
            <MotiView animate={{ rotate: isOpen ? "180deg" : "0deg" }} transition={TURN}>
              <ChevronDown size={20} color="#6B7280" />
            </MotiView>
          </Pressable>
        </View>
        <View className="flex-row items-center justify-between">
          <Pressable
            onPress={onMain}
            hitSlop={4}
            accessibilityRole="switch"
            accessibilityState={{ checked: isMain }}
            className={`h-8 flex-row items-center gap-1.5 rounded-2xl px-3.5 active:scale-95 ${isMain ? "bg-primary" : "bg-gray-200"}`}
          >
            {isMain ? <CheckCircle size={12} color="#FFFFFF" strokeWidth={3} /> : null}
            <Text className={`text-xs font-bold ${isMain ? "text-white" : "text-gray-500"}`}>
              {isMain ? "Main variant" : "Set as main"}
            </Text>
          </Pressable>
          <View className="flex-row items-center gap-4">
            <Limit label="Min" value={group.min} isFixed={isMain} onChange={(min) => onChange({ min })} />
            <Limit label="Max" value={group.max} isFixed={isMain} onChange={(max) => onChange({ max })} />
          </View>
        </View>
      </View>
      {isOpen ? (
        <View className="gap-3 border-t border-gray-100 bg-white/50 p-4">
          <Sortable
            items={options}
            keyOf={(option) => option.key}
            gap={12}
            onMove={(from, to) => onChange({ options: moved(options, from, to) })}
          >
            {(option, _, optionHandle) => (
              <View className="h-[54px] flex-row items-center gap-3 rounded-[24px] border border-gray-100 bg-white px-2">
                {optionHandle}
                <TextInput
                  value={option.name}
                  onChangeText={(name) => change(option.key, { name })}
                  placeholder="Name of the option"
                  placeholderTextColor={isChecked ? "#F87171" : "#9CA3AF"}
                  accessibilityLabel="Name of the option"
                  className={`h-full flex-1 text-sm font-bold ${option.available ? "text-gray-700" : "text-gray-400"}`}
                  style={styles.flat}
                />
                <Text className="text-xs font-bold text-gray-400">+</Text>
                <TextInput
                  value={option.price}
                  onChangeText={(price) => change(option.key, { price: priceDigits(price) })}
                  onBlur={() => !option.price && change(option.key, { price: "0" })}
                  keyboardType="number-pad"
                  selectTextOnFocus
                  accessibilityLabel="Added to the price"
                  className="h-9 w-[120px] rounded-2xl bg-gray-50 px-3 text-right text-sm font-bold text-[#1A1A1A]"
                  style={styles.flat}
                />
                <Text className="text-xs font-bold text-gray-400">đ</Text>
                <Switch
                  value={option.available}
                  onValueChange={(available: boolean) => change(option.key, { available })}
                  accessibilityLabel="In stock"
                  trackColor={{ true: "#A3E635", false: "#E5E7EB" }}
                  thumbColor="#FFFFFF"
                  style={styles.switch}
                />
                <Pressable
                  onPress={() => onChange({ options: options.filter(({ key }) => key !== option.key) })}
                  hitSlop={4}
                  accessibilityRole="button"
                  accessibilityLabel={`Delete ${option.name || "the option"}`}
                  className="h-9 w-9 items-center justify-center rounded-full active:bg-red-50"
                >
                  <Trash2 size={16} color="#D1D5DB" />
                </Pressable>
              </View>
            )}
          </Sortable>
          <Pressable
            onPress={() => onChange({ options: [...options, newOption()] })}
            accessibilityRole="button"
            className="h-12 items-center justify-center rounded-[24px] border-2 border-dashed border-gray-200 active:bg-gray-50"
          >
            <Text className="text-sm font-bold text-gray-400">+ Add option</Text>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}

const TURN = { type: "timing", duration: 200 } as const;

interface LimitProps {
  label: string;
  value: string;
  isFixed: boolean;
  onChange: (value: string) => void;
}

const Limit = ({ label, value, isFixed, onChange }: LimitProps) => (
  <View className="flex-row items-center gap-2">
    <Text className="text-xs font-bold uppercase text-gray-400">{label}</Text>
    <TextInput
      value={value}
      onChangeText={(text) => onChange(text.replace(/\D/g, ""))}
      editable={!isFixed}
      keyboardType="number-pad"
      selectTextOnFocus
      maxLength={2}
      accessibilityLabel={`${label} choices`}
      className={`h-8 w-12 rounded-2xl border border-gray-200 bg-white text-center text-sm font-bold text-[#1A1A1A] ${isFixed ? "opacity-50" : ""}`}
      style={styles.flat}
    />
  </View>
);

const styles = StyleSheet.create({
  groups: { padding: 32, gap: 24 },
  recipe: { padding: 32, gap: 14 },
  add: { boxShadow: "0 4px 6px -1px rgba(120,200,65,0.25)" },
  group: { boxShadow: "0 1px 2px rgba(0,0,0,0.05)" },
  flat: { paddingVertical: 0 },
  switch: { transform: [{ scale: 0.8 }], marginHorizontal: -6 },
});
