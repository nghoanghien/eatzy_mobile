import { useCallback, useEffect, useRef, useState } from "react";

/** What the shapes of the next rows are seen for. */
const NEXT_MS = 250;

interface ShownRowsOptions {
  /** Another question starts at the first rows again. */
  question: unknown;
  /** How many come at once. */
  step: number;
  /** The server still has some. */
  isIncomplete: boolean;
}

/** For rows that are all in memory: shows them step by step, as if the server sent them that way. */
export function useShownRows<T>(all: T[], { question, step, isIncomplete }: ShownRowsOptions) {
  const [shown, setShown] = useState({ question, amount: step });
  const amount = shown.question === question ? shown.amount : step;
  const [isAdding, setIsAdding] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>();
  useEffect(
    () => () => {
      clearTimeout(timer.current);
      setIsAdding(false);
    },
    [question],
  );
  const hasHidden = all.length > amount;
  const loadMore = useCallback(() => {
    if (!hasHidden || isAdding) return;
    setIsAdding(true);
    timer.current = setTimeout(() => {
      setShown({ question, amount: amount + step });
      setIsAdding(false);
    }, NEXT_MS);
  }, [amount, hasHidden, isAdding, question, step]);
  return {
    rows: hasHidden ? all.slice(0, amount) : all,
    hasMore: hasHidden || isIncomplete,
    isLoadingMore: isAdding || (!hasHidden && isIncomplete),
    loadMore,
  };
}
