import { useCallback, useMemo, useState } from "react";

export interface FilterOption {
  value: string;
  label: string;
}

export interface FilterGroup {
  id: string;
  label: string;
  options?: FilterOption[];
  /**
   * `many`: any number of them; `one`: at most one; `amount`: a sum of money that is typed in; `amounts` and
   * `days`: from and to, as `from|to` with either of them empty.
   */
  kind?: "many" | "one" | "amount" | "amounts" | "days";
  /** Badge of a sum: `From 50.000đ`. */
  describe?: (value: string) => string;
}

export type FilterValues = Record<string, string[]>;

const NONE: FilterValues = {};

/** The two ends of `amounts` and `days`. */
export const endsOf = (value = ""): [from: string, to: string] => {
  const [from = "", to = ""] = value.split("|");
  return [from, to];
};

/** `From 01/12/2026`, `Until 05/12/2026` or `01/12/2026 – 05/12/2026` */
export const describeEnds = (format: (value: string) => string) => (value: string) => {
  const [from, to] = endsOf(value);
  return from && to ? `${format(from)} – ${format(to)}` : from ? `From ${format(from)}` : `Until ${format(to)}`;
};

/** What is chosen in the filter sheet of a list, and the badges that show it. */
export function useFilters(groups: FilterGroup[]) {
  const [values, setValues] = useState<FilterValues>(NONE);
  const badges = useMemo(
    () =>
      groups.flatMap((group) =>
        (values[group.id] ?? []).map((value) => ({
          groupId: group.id,
          value,
          label: group.describe?.(value) ?? group.options?.find((option) => option.value === value)?.label ?? value,
        })),
      ),
    [groups, values],
  );
  const remove = useCallback(
    (groupId: string, value: string) =>
      setValues((all) => ({ ...all, [groupId]: (all[groupId] ?? []).filter((v) => v !== value) })),
    [],
  );
  const reset = useCallback(() => setValues(NONE), []);
  return { groups, values, badges, apply: setValues, remove, reset };
}

export type Filters = ReturnType<typeof useFilters>;
