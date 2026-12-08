import React, { memo, useCallback, useRef, useState, type ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";
import { ShimmerBox, usePageWidth } from "..";
import { ArrowDown, ArrowUp, ChevronRight, MotiView, Pressable, Star } from "@repo/ui";
import type { RowAction } from "./ActionSheet";
import { Avatar } from "./Avatar";
import type { SortOptions } from "./FilterSheet";

/** What the names of the columns take, with the space below them. */
export const TABLE_HEAD = 48;
const ROW = 76;
const BUTTON = 36;
const BUTTON_GAP = 6;
const END_SPACE = 12;
/** Room for the columns that are left out on narrower pages: a tablet that is held sideways has it. */
const WIDE = 900;
/** So many rows come in one after the other. */
const ENTERING = 10;

export interface TableColumn<T> {
  id: string;
  label: string;
  /** Its share of the width. */
  flex: number;
  align?: "right";
  /** Left out where the page is not wide. */
  isExtra?: boolean;
  /** The field that a tap on its name sorts by. */
  sort?: string;
  /** While the rows are loading. */
  shape?: "who" | "line" | "pill";
  cell: (item: T) => ReactNode;
}

/** A list as a table, for a tablet. Columns and functions have to stay the same between two renders. */
export interface TableOptions<T> {
  columns: readonly TableColumn<T>[];
  /** Buttons at the end of each row. What a tap on the row does is not among them. */
  actions?: (item: T) => RowAction[];
  /** How many of them there are. */
  actionCount?: number;
  onPress: (item: T) => void;
}

/** Figures on the right of their column would touch the words of the next one. */
const spaceAfter = <T,>(columns: readonly TableColumn<T>[], at: number) =>
  columns[at]?.align && !columns[at + 1]?.align ? END_SPACE : 0;

const actionsWidth = (amount: number) => (amount > 0 ? amount * BUTTON + (amount - 1) * BUTTON_GAP : 18);

export function useTableColumns<T>(columns: readonly TableColumn<T>[] = []) {
  const isWide = usePageWidth() >= WIDE;
  return columns.filter((column) => isWide || !column.isExtra);
}

interface TableHeadProps<T> {
  columns: readonly TableColumn<T>[];
  actionCount?: number;
  sort?: SortOptions;
}

/** Names of the columns. A tap on one of them sorts the list, a second one turns the order around. */
export function TableHead<T>({ columns, actionCount = 0, sort }: TableHeadProps<T>) {
  const [field, direction] = (sort?.value ?? "").split(",");
  return (
    <View style={styles.headSpace}>
      <View className="flex-row items-center gap-3 rounded-[18px] bg-[#E9ECEF] px-4" style={styles.head}>
        {columns.map(({ id, label, flex, align, sort: by }, i) => {
          const canSort = !!by && !!sort?.fields.some(({ value }) => value === by);
          const isOn = canSort && by === field;
          const Arrow = direction === "asc" ? ArrowUp : ArrowDown;
          return (
            <Pressable
              key={id}
              disabled={!canSort}
              onPress={() => sort?.onChange(`${by},${isOn && direction === "desc" ? "asc" : "desc"}`)}
              hitSlop={8}
              accessibilityRole={canSort ? "button" : "text"}
              accessibilityLabel={canSort ? `Sort by ${label}` : label}
              className={`h-full flex-row items-center gap-1 ${align ? "justify-end" : ""} ${canSort ? "active:opacity-60" : ""}`}
              style={{ flex, paddingRight: spaceAfter(columns, i) }}
            >
              <Text
                numberOfLines={1}
                className={`shrink text-[11px] font-bold tracking-tight ${isOn ? "text-[#1A1A1A]" : "text-gray-500"}`}
              >
                {label}
              </Text>
              {isOn ? <Arrow size={12} color="#65A30D" strokeWidth={3} /> : null}
            </Pressable>
          );
        })}
        <View style={{ width: actionsWidth(actionCount) }} />
      </View>
    </View>
  );
}

const TONES = {
  gray: { back: "bg-gray-100", color: "#4B5563" },
  lime: { back: "bg-lime-100", color: "#4D7C0F" },
  amber: { back: "bg-amber-100", color: "#B45309" },
  red: { back: "bg-red-50", color: "#DC2626" },
};

interface TableRowProps<T> extends TableOptions<T> {
  item: T;
  index: number;
  /** Whether the list has only just come: rows further down appear without any movement. */
  isFresh: () => boolean;
}

function Row<T>({ item, index, isFresh, columns, actions, onPress }: TableRowProps<T>) {
  const [isEntering] = useState(() => index < ENTERING && isFresh());
  const buttons = actions?.(item) ?? [];
  // The newest of them, if the page was rendered again since
  const run = useRef(actions);
  run.current = actions;
  const row = (
    <Pressable
      onPress={() => onPress(item)}
      accessibilityRole="button"
      className="flex-row items-center gap-3 bg-white px-4 active:bg-gray-50"
      style={styles.row}
    >
      {columns.map(({ id, flex, align, cell }, i) => (
        <View
          key={id}
          className={`min-w-0 ${align ? "items-end" : ""}`}
          style={{ flex, paddingRight: spaceAfter(columns, i) }}
        >
          {cell(item)}
        </View>
      ))}
      {buttons.length > 0 ? (
        <View className="flex-row" style={styles.buttons}>
          {buttons.map(({ icon: Icon, label, isDanger, tone }, i) => {
            const { back, color } = TONES[isDanger ? "red" : (tone ?? "gray")];
            return (
              <Pressable
                key={label}
                onPress={() => run.current?.(item)[i]?.onPress()}
                hitSlop={3}
                accessibilityRole="button"
                accessibilityLabel={label}
                className={`items-center justify-center rounded-[14px] active:scale-90 ${back}`}
                style={styles.button}
              >
                <Icon size={16} color={color} strokeWidth={2.3} />
              </Pressable>
            );
          })}
        </View>
      ) : (
        <ChevronRight size={18} color="#C4C9D1" />
      )}
    </Pressable>
  );
  return isEntering ? (
    <MotiView
      from={{ opacity: 0, translateY: 10 }}
      animate={{ opacity: 1, translateY: 0 }}
      transition={{ type: "timing", duration: 280, delay: index * 35 }}
    >
      {row}
    </MotiView>
  ) : (
    row
  );
}
export const TableRow = memo(Row) as typeof Row;

/** Between two rows. */
export const TableRule = () => (
  <View className="bg-white px-4">
    <View className="h-px bg-gray-100" />
  </View>
);

/** The rounded ends of the card that the rows make together: as high as they are round, or the rows cut them. */
export const TableTop = () => <View className="h-[18px] rounded-t-[18px] bg-white" />;
export const TableEnd = () => <View className="h-[18px] rounded-b-[18px] bg-white" />;

interface TableShimmerProps<T> {
  columns: readonly TableColumn<T>[];
  actionCount?: number;
  count: number;
  /** More rows of a table that is there already. */
  isMore?: boolean;
}

/** Rows in the shape of the columns, while the real ones are on their way. */
export function TableShimmer<T>({ columns, actionCount = 0, count, isMore }: TableShimmerProps<T>) {
  return (
    <View>
      {isMore ? null : <TableTop />}
      {Array.from({ length: count }, (_, i) => (
        <MotiView
          key={i}
          from={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ type: "timing", duration: 300, delay: i * 45 }}
        >
          {i > 0 || isMore ? <TableRule /> : null}
          <View className="flex-row items-center gap-3 bg-white px-4" style={styles.row}>
            {columns.map(({ id, flex, align, shape = "line" }, at) => (
              <View
                key={id}
                className={align ? "items-end" : ""}
                style={{ flex, paddingRight: spaceAfter(columns, at) }}
              >
                <Shape shape={shape} />
              </View>
            ))}
            <View className="flex-row" style={styles.buttons}>
              {actionCount > 0 ? (
                Array.from({ length: actionCount }, (_button, at) => (
                  <ShimmerBox key={at} tone="gray100" className="rounded-[14px]" style={styles.button} />
                ))
              ) : (
                <View style={{ width: actionsWidth(0) }} />
              )}
            </View>
          </View>
        </MotiView>
      ))}
      <TableEnd />
    </View>
  );
}

const Shape = ({ shape }: { shape: NonNullable<TableColumn<unknown>["shape"]> }) =>
  shape === "pill" ? (
    <ShimmerBox tone="gray100" className="h-6 w-20 max-w-full rounded-full" />
  ) : shape === "who" ? (
    <View className="flex-row items-center gap-3">
      <ShimmerBox className="h-11 w-11 rounded-2xl" />
      <View className="flex-1">
        <Shape shape="line" />
      </View>
    </View>
  ) : (
    <View className="w-full max-w-[120px] gap-2">
      <ShimmerBox className="h-3.5 w-full rounded-md" />
      <ShimmerBox tone="gray100" className="h-3 w-3/5 rounded-md" />
    </View>
  );

interface LinesProps {
  title: ReactNode;
  note?: ReactNode;
  align?: "right";
  /** Classes of the upper line, for a figure in colour. */
  look?: string;
}

/** What a cell says, and something smaller below it. */
export const Lines = ({ title, note, align, look = "text-[#1A1A1A]" }: LinesProps) => (
  <View className={align ? "items-end" : ""}>
    <Text numberOfLines={1} className={`text-[14px] font-bold leading-[19px] tracking-tight ${look}`}>
      {title}
    </Text>
    {note ? (
      <Text numberOfLines={1} className="mt-0.5 text-xs font-medium leading-[16px] text-gray-400">
        {note}
      </Text>
    ) : null}
  </View>
);

interface WhoProps extends LinesProps {
  name: string;
  photo?: string | null;
  /** Without it, a store. */
  person?: { gender?: string | null };
}

/** The person or the store that a row is about. */
export const Who = ({ name, photo, person, ...lines }: WhoProps) => (
  <View className="flex-row items-center gap-3">
    <Avatar name={name} uri={photo} gender={person?.gender} isStore={!person} size={44} radius={16} />
    <View className="min-w-0 flex-1">
      <Lines {...lines} />
    </View>
  </View>
);

/** How somebody is rated, by how many. */
export const Rating = ({ value, note }: { value?: number | null; note?: string }) =>
  value ? (
    <View>
      <View className="flex-row items-center gap-1">
        <Star size={13} color="#F59E0B" fill="#F59E0B" />
        <Text className="text-[14px] font-bold leading-[19px] tracking-tight text-[#1A1A1A]">{value.toFixed(1)}</Text>
      </View>
      {note ? (
        <Text numberOfLines={1} className="mt-0.5 text-xs font-medium leading-[16px] text-gray-400">
          {note}
        </Text>
      ) : null}
    </View>
  ) : (
    <Lines title="--" note={note} />
  );

/** True for a moment after `isWaiting` is over. */
export function useFreshRows(isWaiting: boolean) {
  const since = useRef(0);
  const was = useRef(true);
  if (was.current !== isWaiting) {
    was.current = isWaiting;
    if (!isWaiting) since.current = Date.now();
  }
  return useCallback(() => Date.now() - since.current < 600, []);
}

const styles = StyleSheet.create({
  headSpace: { height: TABLE_HEAD },
  head: { height: 40 },
  row: { height: ROW },
  button: { width: BUTTON, height: BUTTON },
  buttons: { gap: BUTTON_GAP },
});
