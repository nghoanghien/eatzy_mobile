import { useEffect, useState, useTransition } from "react";

/**
 * `true` some time after mounting: when to build, in the background, what a later tap will show.
 * Follows `isWanted`, as late as `delay` each time.
 */
export function useIdleReady(delay: number, isWanted = true) {
  const [isReady, setIsReady] = useState(false);
  // The hook, not `startTransition` of React 18.3: that one crashes in the renderer of React Native 0.76
  const [, startTransition] = useTransition();
  useEffect(() => {
    const timer = setTimeout(() => startTransition(() => setIsReady(isWanted)), delay);
    return () => clearTimeout(timer);
  }, [delay, isWanted, startTransition]);
  return isReady;
}
