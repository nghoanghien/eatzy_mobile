import { useEffect, useState, useTransition, type ReactNode } from "react";
import { afterSplash } from "../splash/splashHold";

/**
 * `true` some time after mounting, or after the splash has gone: when to build, in the background, what a later tap will show.
 * Follows `isWanted`, as late as `delay` each time.
 */
export function useIdleReady(delay: number, isWanted = true) {
  const [isReady, setIsReady] = useState(false);
  // The hook, not `startTransition` of React 18.3: that one crashes in the renderer of React Native 0.76
  const [, startTransition] = useTransition();
  useEffect(
    () => afterSplash(() => startTransition(() => setIsReady(isWanted)), delay),
    [delay, isWanted, startTransition],
  );
  return isReady;
}

/** For what stands in for something still loading: under the splash nobody sees it, and it holds up the page itself. */
export function AfterSplash({ children }: { children: ReactNode }) {
  return useIdleReady(0) ? children : null;
}
