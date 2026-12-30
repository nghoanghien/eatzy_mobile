import React, { useMemo } from "react";
import { StyleSheet, Text, View } from "react-native";
import {
  CalendarRange,
  ChevronDown,
  ImageWithFallback,
  Pressable,
  RefreshCw,
  useOverlayState,
  type LucideIcon,
} from "@repo/ui";
import { useShapes } from "../hooks/useIdleReady";
import { Card } from "../kit/Details";
import { count, vnd } from "../kit/format";
import { EmptyState } from "../ui/EmptyState";
import { ShimmerBox } from "../ui/ShimmerBox";
import { Columns } from "../ui/wide";
import { MoneyBars } from "./MoneyBars";
import { OptionsSheet } from "./OptionsSheet";
import { PeriodChips } from "./PeriodChips";
import { RangeSheet } from "./RangeSheet";
import { groupsOf, spanName, sumOf, type Measure, type MoneyGroup, type MonthsShown } from "./spans";
import type { MoneyData } from "./useOrderMoney";
import type { Period } from "./usePeriod";

const MONTHS_LABEL: Record<MonthsShown, string> = { six: "6 months", year: "This year" };

export interface MoneyReportProps {
  period: Period;
  data: MoneyData;
  /** What is looked at. */
  measure: Measure;
  /** What is counted: `order`. */
  noun: string;
  groups: {
    title: string;
    icon: LucideIcon;
    /** The measure that they always show, when they know no other. */
    measure?: string;
    /** Of one group, when that is not what `noun` says. */
    describe?: (count: number) => string;
    /** For a group without a photo. */
    iconOf?: (group: MoneyGroup) => LucideIcon;
  };
  /** When there is nothing in the days that are looked at. */
  empty: { title: string; text: string };
}

/** Money of the last weeks, the last months or a range of one's own: a bar for each part, and what it was made of. */
export function MoneyReport({ period, data, measure, noun, groups, empty }: MoneyReportProps) {
  const { mode, spans, picked, shown, today, range, months } = period;
  const sheet = useOverlayState();
  const monthsSheet = useOverlayState();
  const { days } = data;
  const bars = useMemo(
    () => days && spans.map((span) => ({ span, ...sumOf(days, span, measure.id) })),
    [days, spans, measure],
  );
  const isShaped = useShapes(!bars);
  const sum = days && sumOf(days, shown, measure.id);
  const amountOf = (amount: number, isCount?: boolean) => (isCount ? count(amount, noun) : vnd(amount));
  const groupMeasure = groups.measure ?? measure.id;
  const isGroupCount = !groups.measure && measure.isCount;
  const shownGroups = useMemo(() => data.parts && groupsOf(data.parts, groupMeasure), [data.parts, groupMeasure]);
  const isGroupsShaped = useShapes(!shownGroups);
  const isEmpty = !!bars?.every(({ amount }) => amount <= 0);
  const hasOrders = !!days?.some(({ orders }) => orders > 0);
  const total = shownGroups?.reduce((all, { amount }) => all + amount, 0) ?? 0;

  return (
    <View className="gap-4">
      <PeriodChips period={period} onChooseDates={() => sheet.setIsOpen(true)} />

      {data.isError ? (
        <EmptyState
          className="py-16"
          icon={RefreshCw}
          title="Could not load the report"
          description="Check your connection and try again."
          buttonText="Try again"
          onButtonPress={() => void data.refresh()}
        />
      ) : (
        <Columns gap={16}>
          <Card>
            <View className="flex-row items-center justify-between gap-3">
              <Text numberOfLines={1} className="flex-1 text-[13px] font-semibold text-gray-500">
                {measure.label} · {spanName(mode, shown, today)}
              </Text>
              {mode === "month" ? (
                <Pressable
                  onPress={() => monthsSheet.setIsOpen(true)}
                  hitSlop={8}
                  accessibilityRole="button"
                  accessibilityLabel={`Months shown: ${MONTHS_LABEL[months]}`}
                  className="h-9 flex-row items-center gap-1 rounded-full bg-gray-100 pl-3.5 pr-2.5 active:scale-95"
                >
                  <Text className="text-xs font-bold text-gray-600">{MONTHS_LABEL[months]}</Text>
                  <ChevronDown size={14} color="#9CA3AF" strokeWidth={2.6} />
                </Pressable>
              ) : null}
            </View>
            {sum && bars && !isShaped ? (
              <>
                <View className="mb-5 mt-1 flex-row items-baseline gap-2">
                  <Text
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.6}
                    className="shrink text-[28px] font-bold leading-[38px] tracking-tight text-[#1A1A1A]"
                  >
                    {amountOf(sum.amount, measure.isCount)}
                  </Text>
                  {measure.isCount ? null : (
                    <Text className="text-[13px] font-semibold text-gray-400">({count(sum.orders, noun)})</Text>
                  )}
                </View>
                <MoneyBars
                  key={`${measure.id}${mode}${months}${range.from}${range.to}`}
                  bars={bars}
                  picked={picked}
                  onPick={period.pick}
                  noun={noun}
                  isCount={measure.isCount}
                  empty={!hasOrders ? empty : { ...empty, title: `No ${measure.label.toLowerCase()} in these days` }}
                />
              </>
            ) : (
              <>
                <ShimmerBox tone="gray100" className="mb-5 mt-1 h-[38px] w-44 rounded-2xl" />
                <ShimmerBox tone="gray100" className="h-[194px] rounded-3xl" />
              </>
            )}
          </Card>

          {isEmpty ? null : (
            <Card title={groups.title} icon={groups.icon}>
              {isGroupsShaped || !shownGroups ? (
                <View className="gap-4">
                  {[0, 1, 2].map((row) => (
                    <ShimmerBox key={row} tone="gray100" className="h-12 rounded-2xl" />
                  ))}
                </View>
              ) : shownGroups.length > 0 ? (
                <View className="gap-5">
                  {shownGroups.map((group) => (
                    <GroupRow
                      key={group.id || "others"}
                      group={group}
                      amount={amountOf(group.amount, isGroupCount)}
                      share={total > 0 ? group.amount / total : 0}
                      detail={isGroupCount ? undefined : (groups.describe ?? ((n) => count(n, noun)))(group.count)}
                      icon={groups.iconOf?.(group) ?? groups.icon}
                    />
                  ))}
                </View>
              ) : (
                <EmptyState className="py-6" icon={groups.icon} title={empty.title} description={empty.text} />
              )}
            </Card>
          )}
        </Columns>
      )}
      <OptionsSheet
        state={monthsSheet}
        title="Months shown"
        icon={CalendarRange}
        options={(["six", "year"] as const).map((id) => ({ id, label: MONTHS_LABEL[id] }))}
        value={months}
        onPick={period.showMonths}
      />
      <RangeSheet state={sheet} today={today} value={range} onApply={period.showRange} />
    </View>
  );
}

interface GroupRowProps {
  group: MoneyGroup;
  amount: string;
  /** 0 to 1 */
  share: number;
  detail?: string;
  icon: LucideIcon;
}

function GroupRow({ group, amount, share, detail, icon: Icon }: GroupRowProps) {
  return (
    <View className="flex-row items-center gap-3">
      <View className="h-12 w-12 items-center justify-center overflow-hidden rounded-2xl bg-gray-100">
        {group.photo ? (
          <ImageWithFallback
            src={group.photo}
            containerClassName="h-full w-full"
            className="h-full w-full"
            contentFit="cover"
          />
        ) : (
          <Icon size={20} color="#6B7280" />
        )}
      </View>
      <View className="flex-1">
        <View className="flex-row items-baseline justify-between gap-3">
          <Text numberOfLines={1} className="flex-1 text-sm font-bold text-[#1A1A1A]">
            {group.name}
          </Text>
          <Text className="text-sm font-bold text-[#1A1A1A]">{amount}</Text>
        </View>
        <Text className="mt-0.5 text-xs font-medium text-gray-400">
          {[`${Math.round(share * 100)}%`, detail].filter(Boolean).join(" · ")}
        </Text>
        <View className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-gray-100">
          <View className="h-full rounded-full bg-lime-500" style={[styles.share, { width: `${share * 100}%` }]} />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({ share: { minWidth: 4 } });
