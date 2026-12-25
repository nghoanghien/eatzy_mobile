import { useEffect, useState, useTransition } from "react";
import { afterSplash } from "../splash/splashHold";

/** After the splash. The first page gets the time to play its entrance. */
const FIRST_MS = 900;
const NEXT_MS = 700;

/**
 * How many of the pages are to be built, from the first one on. They follow one by one, as the user looks at the first:
 * building a page on the tap itself took over a second.
 */
export function useReadyTabs(count: number) {
  const [ready, setReady] = useState(1);
  const [, startTransition] = useTransition();
  useEffect(() => {
    if (ready >= count) return;
    return afterSplash(() => startTransition(() => setReady((n) => n + 1)), ready === 1 ? FIRST_MS : NEXT_MS);
  }, [count, ready, startTransition]);
  return ready;
}
