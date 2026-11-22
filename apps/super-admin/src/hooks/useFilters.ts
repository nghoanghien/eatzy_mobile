import { useCallback, useMemo, useState } from "react";

export interface FilterOption {
  value: string;
  label: string;
}

export interface FilterGroup {
  id: string;
  label: string;
  options: FilterOption[];
  /** `many`: any number of them; `one`: at most one; `amount`: a sum of money that is typed in. */
  kind?: "many" | "one" | "amount";
  /** Badge of a sum: `From 50.000đ`. */
  describe?: (value: string) => string;
}

export type FilterValues = Record<string, string[]>;

const NONE: FilterValues = {};

/** What is chosen in the filter sheet of a list, and the badges that show it. */
export function useFilters(groups: FilterGroup[]) {
  const [values, setValues] = useState<FilterValues>(NONE);
  const badges = useMemo(
    () =>
      groups.flatMap((group) =>
        (values[group.id] ?? []).map((value) => ({
          groupId: group.id,
          value,
          label: group.describe?.(value) ?? group.options.find((option) => option.value === value)?.label ?? value,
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
