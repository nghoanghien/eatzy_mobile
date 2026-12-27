import { useEffect, useRef, useState, useTransition } from "react";
import { queueBuild, type QueuedBuild } from "../splash/buildAhead";

/** After the splash. The first page gets the time to play its entrance. */
const FIRST_MS = 900;

/**
 * How many of the pages are to be built, from the first one on. They follow one by one, as the user looks at the first:
 * building a page on the tap itself took over a second.
 */
export function useReadyTabs(count: number) {
  const [ready, setReady] = useState(1);
  const [, startTransition] = useTransition();
  const build = useRef<QueuedBuild>();
  useEffect(() => {
    build.current?.done();
    if (ready >= count) return;
    build.current = queueBuild({
      delay: ready === 1 ? FIRST_MS : 0,
      isNear: () => true,
      start: () => startTransition(() => setReady((n) => n + 1)),
    });
    return build.current.giveUp;
  }, [count, ready, startTransition]);
  return ready;
}
