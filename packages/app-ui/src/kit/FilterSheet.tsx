import React, { useEffect, useImperativeHandle, useState, type MutableRefObject } from "react";
import { Text, View } from "react-native";
import { ArrowDown, ArrowUp, Check, Filter, Pressable, useOverlayState, type LucideIcon } from "@repo/ui";
import { endsOf, type FilterGroup, type Filters, type FilterValues } from "./useFilters";
import { Button } from "./Button";
import { AmountField, DateField } from "./Fields";
import { useIdleReady } from "../hooks/useIdleReady";
import { Card } from "./Details";
import { Sheet, closable } from "./Sheet";

export interface SortOptions {
  fields: { value: string; label: string }[];
  /** `createdAt,desc` */
  value: string;
  onChange: (value: string) => void;
}

interface FilterSheetProps {
  /** Opens it. Whether it is open is known here only, so that the list does not render again at the tap. */
  opener: MutableRefObject<(() => void) | null>;
  filters: Filters;
  sort?: SortOptions;
}

/** Order and filters of a list. Nothing changes in the list before they are applied. */
export function FilterSheet({ opener, filters, sort }: FilterSheetProps) {
  const state = useOverlayState();
  const { setIsOpen } = state;
  useImperativeHandle(opener, () => () => setIsOpen(true), [setIsOpen]);
  const [draft, setDraft] = useState<FilterValues>(filters.values);
  const [order, setOrder] = useState(sort?.value ?? "");
  const { isOpen } = state;
  const { values } = filters;
  const sortValue = sort?.value ?? "";
  useEffect(() => {
    if (!isOpen) return;
    setDraft(values);
    setOrder(sortValue);
  }, [isOpen, sortValue, values]);

  // Built ahead: a page is hardly open when somebody wants to filter it
  const isPrepared = useIdleReady(1200);
  const sheet = { ...closable(state), isPrepared };
  const toggle = (group: FilterGroup, value: string) =>
    setDraft((all) => {
      const chosen = all[group.id] ?? [];
      const rest = chosen.filter((v) => v !== value);
      if (rest.length < chosen.length) return { ...all, [group.id]: rest };
      return { ...all, [group.id]: group.kind === "one" ? [value] : [...chosen, value] };
    });
  const [sortField, direction] = order.split(",");
  const hasFilters = filters.badges.length > 0 || Object.values(draft).some((chosen) => !!chosen?.length);

  return (
    <Sheet
      sheet={sheet}
      title="Filters"
      icon={Filter}
      height={filters.groups.length > 1 || sort ? "78%" : "56%"}
      isForm
      footer={
        <>
          {hasFilters ? (
            <Button
              look="plain"
              label="Reset"
              isWide={false}
              onPress={() => {
                filters.reset();
                sheet.close();
              }}
            />
          ) : null}
          <Button
            label="Apply"
            icon={Check}
            onPress={() => {
              filters.apply(draft);
              if (sort && order !== sort.value) sort.onChange(order);
              sheet.close();
            }}
          />
        </>
      }
    >
      {sort ? (
        <Card title="Sort by">
          <View className="flex-row flex-wrap gap-2">
            {sort.fields.map(({ value, label }) => {
              const isOn = value === sortField;
              return (
                <Choice
                  key={value}
                  label={label}
                  isOn={isOn}
                  icon={isOn ? (direction === "asc" ? ArrowUp : ArrowDown) : undefined}
                  onPress={() => setOrder(`${value},${isOn && direction === "desc" ? "asc" : "desc"}`)}
                />
              );
            })}
          </View>
        </Card>
      ) : null}
      {filters.groups.map((group) => (
        <Card key={group.id} title={group.label}>
          {group.kind === "amount" ? (
            <AmountField
              label="Amount"
              value={Number(draft[group.id]?.[0] ?? 0)}
              onChange={(amount) => setDraft((all) => ({ ...all, [group.id]: amount > 0 ? [String(amount)] : [] }))}
            />
          ) : group.kind === "amounts" || group.kind === "days" ? (
            <Ends
              kind={group.kind}
              value={draft[group.id]?.[0]}
              onChange={(ends) => setDraft((all) => ({ ...all, [group.id]: ends === "|" ? [] : [ends] }))}
            />
          ) : (
            <View className="flex-row flex-wrap gap-2">
              {group.options?.map(({ value, label }) => (
                <Choice
                  key={value}
                  label={label}
                  isOn={!!draft[group.id]?.includes(value)}
                  icon={draft[group.id]?.includes(value) ? Check : undefined}
                  onPress={() => toggle(group, value)}
                />
              ))}
            </View>
          )}
        </Card>
      ))}
    </Sheet>
  );
}

interface EndsProps {
  kind: "amounts" | "days";
  value?: string;
  onChange: (value: string) => void;
}

function Ends({ kind, value, onChange }: EndsProps) {
  const [from, to] = endsOf(value);
  const set = { from: (next: string) => onChange(`${next}|${to}`), to: (next: string) => onChange(`${from}|${next}`) };
  if (kind === "days")
    return (
      <View className="gap-3">
        <DateField label="From" value={from} onChange={set.from} canClear />
        <DateField label="To" value={to} onChange={set.to} canClear />
      </View>
    );
  return (
    <View className="flex-row gap-3">
      <View className="flex-1">
        <AmountField label="From" value={Number(from)} onChange={(n) => set.from(n ? String(n) : "")} />
      </View>
      <View className="flex-1">
        <AmountField label="To" value={Number(to)} onChange={(n) => set.to(n ? String(n) : "")} placeholder="Any" />
      </View>
    </View>
  );
}

export function Choice({
  label,
  isOn,
  icon: Icon,
  disabled,
  onPress,
}: {
  label: string;
  isOn: boolean;
  icon?: LucideIcon;
  disabled?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: isOn, disabled }}
      className={`h-11 flex-row items-center gap-1.5 rounded-full px-4 active:scale-95 ${isOn ? "bg-[#1A1A1A]" : "bg-gray-100"}`}
      style={disabled && !isOn ? { opacity: 0.4 } : undefined}
    >
      {Icon ? <Icon size={14} color="#A3E635" strokeWidth={3} /> : null}
      <Text className={`text-[13px] font-bold ${isOn ? "text-white" : "text-gray-500"}`}>{label}</Text>
    </Pressable>
  );
}
