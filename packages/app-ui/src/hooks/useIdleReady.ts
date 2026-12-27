import { useEffect, useRef, useState, useTransition, type ReactNode } from "react";
import { queueBuild, type QueuedBuild } from "../splash/buildAhead";
import { afterSplash } from "../splash/splashHold";
import { useIsPageVisible } from "../ui/pageVisibility";

/** `true` this long after mounting, or after the splash has gone. Follows `isWanted`, as late as `delay` each time. */
export function useLater(delay: number, isWanted = true) {
  const [isReady, setIsReady] = useState(false);
  // The hook, not `startTransition` of React 18.3: that one crashes in the renderer of React Native 0.76
  const [, startTransition] = useTransition();
  useEffect(
    () => afterSplash(() => startTransition(() => setIsReady(isWanted)), delay),
    [delay, isWanted, startTransition],
  );
  return isReady;
}

/**
 * When to build, in the background, what a later tap will show: at the earliest `delay` after mounting or after the
 * splash, and then when it is its turn, see `createBuildQueue`. Follows `isWanted`.
 */
export function useIdleReady(delay: number, isWanted = true) {
  const [isReady, setIsReady] = useState(false);
  const [, startTransition] = useTransition();
  const isNear = useRef(true);
  isNear.current = useIsPageVisible();
  const build = useRef<QueuedBuild>();
  useEffect(() => {
    if (!isWanted) return afterSplash(() => startTransition(() => setIsReady(false)), delay);
    build.current = queueBuild({
      delay,
      isNear: () => isNear.current,
      start: () => startTransition(() => setIsReady(true)),
    });
    return build.current.giveUp;
  }, [delay, isWanted, startTransition]);
  useEffect(() => {
    if (isReady) build.current?.done();
  }, [isReady]);
  return isReady;
}

/** For what stands in for something still loading: under the splash nobody sees it, and it holds up the page itself. */
export function AfterSplash({ children }: { children: ReactNode }) {
  return useLater(0) ? children : null;
}
