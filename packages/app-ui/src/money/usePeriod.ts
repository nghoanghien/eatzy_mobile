import { useCallback, useMemo, useState, useTransition } from "react";
import { quickRanges, spansOf, todayInVietnam, type MonthsShown, type PeriodMode, type Span } from "./spans";

interface Choice {
  mode: PeriodMode;
  /** Of `custom`. */
  range: Span;
  /** Of `month`. */
  months: MonthsShown;
  /** The bar that is looked at. */
  picked: number;
}

export type Period = ReturnType<typeof usePeriod>;

/** Which days a report is about: the last weeks, the last months or a range of one's own. */
export function usePeriod() {
  const [today] = useState(todayInVietnam);
  /** The last bar is looked at first: that is now. */
  const choose = useCallback(
    (choice: Omit<Choice, "picked">): Choice => ({
      ...choice,
      picked: spansOf(choice.mode, choice.range, today, choice.months).length - 1,
    }),
    [today],
  );
  const [{ mode, range, months, picked }, setNow] = useState(() =>
    choose({ mode: "week", range: quickRanges(today)[1]!.range, months: "six" }),
  );
  // The report is built in between everything else: in one go it would hold up the answer to the tap
  const [, startTransition] = useTransition();
  const setChoice = useCallback(
    (next: (now: Choice) => Choice) => startTransition(() => setNow(next)),
    [startTransition],
  );
  const spans = useMemo(() => spansOf(mode, range, today, months), [mode, range, today, months]);
  const all = useMemo<Span>(() => ({ from: spans[0]!.from, to: spans[spans.length - 1]!.to }), [spans]);

  const show = useCallback(
    (next: "week" | "month") => setChoice((now) => choose({ ...now, mode: next })),
    [choose, setChoice],
  );
  const showMonths = useCallback(
    (next: MonthsShown) => setChoice((now) => choose({ ...now, mode: "month", months: next })),
    [choose, setChoice],
  );
  const showRange = useCallback(
    (next: Span) => setChoice((now) => choose({ ...now, mode: "custom", range: next })),
    [choose, setChoice],
  );
  const pick = useCallback((at: number) => setChoice((now) => ({ ...now, picked: at })), [setChoice]);
  return {
    today,
    mode,
    range,
    months,
    spans,
    all,
    picked,
    shown: spans[picked] ?? all,
    show,
    showMonths,
    showRange,
    pick,
  };
}
