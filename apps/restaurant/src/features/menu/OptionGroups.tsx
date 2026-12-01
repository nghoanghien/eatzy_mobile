import React, { useState } from "react";
import { StyleSheet, Switch, Text, TextInput, View } from "react-native";
import { Ringed, Sortable, moved } from "@repo/app-ui/kit";
import { CheckCircle, ChevronDown, ListPlus, MotiView, Plus, Pressable, Trash2 } from "@repo/ui";
import type { GroupDraft, OptionDraft } from "./dishDraft";

/** The customer app shows the group with this name first, and counts it into the price of the dish. */
const MAIN = /^variant\b[\s:-]*/i;

let nextKey = 0;
const newOption = (): OptionDraft => ({ key: `new-${++nextKey}`, id: null, name: "", price: "0", available: true });
const newGroup = (): GroupDraft => ({
  key: `new-${++nextKey}`,
  id: null,
  name: "",
  min: "0",
  max: "1",
  options: [newOption()],
});

interface OptionGroupsProps {
  groups: GroupDraft[];
  onChange: (groups: GroupDraft[]) => void;
  /** Marks the names that are missing. */
  isChecked: boolean;
}

/** What customers can choose with a dish: sizes, toppings and so on. */
export function OptionGroups({ groups, onChange, isChecked }: OptionGroupsProps) {
  const [closed, setClosed] = useState<ReadonlySet<string>>(new Set());
  const patch = (key: string, next: Partial<GroupDraft>) =>
    onChange(groups.map((group) => (group.key === key ? { ...group, ...next } : group)));

  const setMain = (key: string) =>
    onChange(
      groups.map((group) => {
        const plain = group.name.replace(MAIN, "");
        if (group.key !== key) return MAIN.test(group.name) ? { ...group, name: plain } : group;
        if (MAIN.test(group.name)) return { ...group, name: plain };
        return { ...group, name: plain ? `Variant: ${plain}` : "Variant", min: "1", max: "1" };
      }),
    );

  return (
    <>
      <Pressable
        onPress={() => onChange([...groups, newGroup()])}
        accessibilityRole="button"
        className="h-14 flex-row items-center justify-center gap-2 rounded-[24px] bg-[#1A1A1A] active:scale-[0.98]"
      >
        <ListPlus size={18} color="#FFFFFF" />
        <Text className="text-sm font-bold text-white">Add group</Text>
      </Pressable>
      {groups.length === 0 ? (
        <Text className="py-8 text-center text-[13px] font-medium text-gray-400">
          Sizes, toppings and other choices go here.
        </Text>
      ) : null}
      <Sortable items={groups} keyOf={(group) => group.key} onMove={(from, to) => onChange(moved(groups, from, to))}>
        {(group, _, handle) => {
          const isMain = MAIN.test(group.name);
          const isOpen = !closed.has(group.key);
          const change = (key: string, next: Partial<OptionDraft>) =>
            patch(group.key, {
              options: group.options.map((option) => (option.key === key ? { ...option, ...next } : option)),
            });
          return (
            <View
              className={`overflow-hidden rounded-[28px] border-2 ${isMain ? "border-lime-300 bg-lime-50" : "border-gray-100 bg-white"}`}
              style={styles.group}
            >
              <View className={`gap-3 p-3 ${isMain ? "bg-lime-100/60" : "bg-gray-50"}`}>
                <View className="flex-row items-center gap-2">
                  {handle}
                  <Ringed
                    radius={14}
                    className={`h-11 flex-1 border bg-white ${
                      isChecked && !group.name.trim() ? "border-red-300" : "border-gray-200"
                    }`}
                  >
                    {(focus) => (
                      <TextInput
                        {...focus}
                        value={group.name}
                        onChangeText={(name) => patch(group.key, { name })}
                        placeholder="Name of the group"
                        placeholderTextColor="#9CA3AF"
                        accessibilityLabel="Name of the group"
                        className="h-full px-3 text-[15px] font-bold text-[#1A1A1A]"
                        style={styles.input}
                      />
                    )}
                  </Ringed>
                  <Pressable
                    onPress={() => {
                      const next = new Set(closed);
                      if (isOpen) next.add(group.key);
                      else next.delete(group.key);
                      setClosed(next);
                    }}
                    accessibilityLabel={isOpen ? "Close" : "Open"}
                    className="h-10 w-9 items-center justify-center"
                  >
                    <MotiView
                      animate={{ rotate: isOpen ? "180deg" : "0deg" }}
                      transition={{ type: "timing", duration: 200 }}
                    >
                      <ChevronDown size={18} color="#6B7280" />
                    </MotiView>
                  </Pressable>
                  <Pressable
                    onPress={() => onChange(groups.filter(({ key }) => key !== group.key))}
                    accessibilityLabel={`Delete ${group.name || "the group"}`}
                    className="h-10 w-10 items-center justify-center rounded-xl bg-red-50 active:scale-90"
                  >
                    <Trash2 size={16} color="#EF4444" />
                  </Pressable>
                </View>
                <View className="flex-row items-center gap-2 pl-1">
                  <Pressable
                    onPress={() => setMain(group.key)}
                    accessibilityRole="switch"
                    accessibilityState={{ checked: isMain }}
                    className={`h-9 flex-row items-center gap-1.5 rounded-xl px-3 active:scale-95 ${isMain ? "bg-primary" : "bg-gray-200/70"}`}
                  >
                    {isMain ? <CheckCircle size={13} color="#1A1A1A" strokeWidth={3} /> : null}
                    <Text className={`text-[11px] font-bold ${isMain ? "text-[#1A1A1A]" : "text-gray-500"}`}>
                      Main variant
                    </Text>
                  </Pressable>
                  <View className="flex-1" />
                  <Limit label="Min" value={group.min} isFixed={isMain} onChange={(min) => patch(group.key, { min })} />
                  <Limit label="Max" value={group.max} isFixed={isMain} onChange={(max) => patch(group.key, { max })} />
                </View>
              </View>
              {isOpen ? (
                <View className="gap-2 p-3">
                  <Sortable
                    items={group.options}
                    keyOf={(option) => option.key}
                    gap={8}
                    onMove={(from, to) => patch(group.key, { options: moved(group.options, from, to) })}
                  >
                    {(option, _, optionHandle) => (
                      <View className="h-[52px] flex-row items-center gap-1.5 rounded-2xl border border-gray-100 bg-white pl-1 pr-1.5">
                        {optionHandle}
                        <Ringed
                          radius={10}
                          className={`h-9 flex-1 ${isChecked && !option.name.trim() ? "bg-red-50" : "bg-white"}`}
                        >
                          {(focus) => (
                            <TextInput
                              {...focus}
                              value={option.name}
                              onChangeText={(name) => change(option.key, { name })}
                              placeholder="Name"
                              placeholderTextColor="#9CA3AF"
                              accessibilityLabel="Name of the choice"
                              className={`h-full px-1.5 text-[13px] font-bold ${
                                option.available ? "text-[#1A1A1A]" : "text-gray-400"
                              }`}
                              style={styles.input}
                            />
                          )}
                        </Ringed>
                        <Ringed radius={12} className="h-9 flex-row items-center border border-gray-200 bg-white px-2">
                          {({ onFocus, onBlur }) => (
                            <>
                              <Text className="text-xs font-bold text-gray-400">+</Text>
                              <TextInput
                                value={option.price}
                                onChangeText={(price) =>
                                  change(option.key, { price: price.replace(/\D/g, "").replace(/^0+(?=\d)/, "") })
                                }
                                onFocus={onFocus}
                                onBlur={() => {
                                  onBlur();
                                  if (!option.price) change(option.key, { price: "0" });
                                }}
                                keyboardType="number-pad"
                                selectTextOnFocus
                                accessibilityLabel="Added to the price"
                                className="h-9 min-w-[44px] text-right text-[13px] font-bold text-primary"
                                style={styles.input}
                              />
                              <Text className="ml-0.5 text-xs font-bold text-primary">đ</Text>
                            </>
                          )}
                        </Ringed>
                        <Switch
                          value={option.available}
                          onValueChange={(available: boolean) => change(option.key, { available })}
                          accessibilityLabel="In stock"
                          trackColor={{ true: "#A3E635", false: "#E5E7EB" }}
                          thumbColor="#FFFFFF"
                          style={styles.switch}
                        />
                        <Pressable
                          onPress={() =>
                            patch(group.key, { options: group.options.filter(({ key }) => key !== option.key) })
                          }
                          hitSlop={4}
                          accessibilityLabel={`Delete ${option.name || "the choice"}`}
                          className="h-9 w-8 items-center justify-center active:opacity-60"
                        >
                          <Trash2 size={15} color="#EF4444" />
                        </Pressable>
                      </View>
                    )}
                  </Sortable>
                  <Pressable
                    onPress={() => patch(group.key, { options: [...group.options, newOption()] })}
                    accessibilityRole="button"
                    className="h-11 flex-row items-center justify-center gap-1.5 rounded-2xl border border-dashed border-gray-300 active:bg-gray-50"
                  >
                    <Plus size={15} color="#6B7280" strokeWidth={2.6} />
                    <Text className="text-xs font-bold text-gray-500">Add option</Text>
                  </Pressable>
                </View>
              ) : null}
            </View>
          );
        }}
      </Sortable>
    </>
  );
}

interface LimitProps {
  label: string;
  value: string;
  isFixed: boolean;
  onChange: (value: string) => void;
}

const Limit = ({ label, value, isFixed, onChange }: LimitProps) => (
  <Ringed
    radius={12}
    className={`h-9 flex-row items-center gap-1.5 border border-gray-200 bg-white px-2.5 ${isFixed ? "opacity-50" : ""}`}
  >
    {(focus) => (
      <>
        <Text className="text-[10px] font-bold uppercase text-gray-400">{label}</Text>
        <TextInput
          {...focus}
          value={value}
          onChangeText={(text) => onChange(text.replace(/\D/g, ""))}
          editable={!isFixed}
          keyboardType="number-pad"
          selectTextOnFocus
          maxLength={2}
          accessibilityLabel={`${label} choices`}
          className="h-9 w-6 text-center text-[13px] font-bold text-[#1A1A1A]"
          style={styles.input}
        />
      </>
    )}
  </Ringed>
);

const styles = StyleSheet.create({
  group: { boxShadow: "0 2px 10px rgba(0,0,0,0.03)" },
  input: { paddingVertical: 0 },
  switch: { transform: [{ scale: 0.8 }], marginHorizontal: -4 },
});
