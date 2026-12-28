import { useDeferredValue, useEffect, useRef, useState, useTransition } from "react";
import { queueBuild, type QueuedBuild } from "../splash/buildAhead";
import { afterSplash, isUnderSplash } from "../splash/splashHold";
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

/**
 * Whether the shapes of something loading are to stay: until its answer has come, and then until the page has been built
 * with it. That happens in between everything else, for in one go nothing answered to the finger for a second.
 * The first page of the app has them until the splash has gone, also when its content was kept from the last time:
 * built at once, that content held up the splash as well.
 */
export function useShapes(isLoading: boolean) {
  const wasLoading = useDeferredValue(isLoading);
  const [isOpening, setIsOpening] = useState(isUnderSplash);
  const [, startTransition] = useTransition();
  useEffect(() => afterSplash(() => startTransition(() => setIsOpening(false)), 0), [startTransition]);
  return isLoading || wasLoading || isOpening;
}

/** Between two parts of a page: enough for the last one to be drawn, and for a finger to be answered. */
const PART_MS = 80;

/** How many of the `count` parts of a page are to be there. Those that come after the `first` follow one by one. */
export function useParts(count: number, first: number) {
  const [built, setBuilt] = useState(first);
  const [, startTransition] = useTransition();
  useEffect(() => {
    if (built >= count) return;
    const timer = setTimeout(() => startTransition(() => setBuilt((n) => n + 1)), PART_MS);
    return () => clearTimeout(timer);
  }, [built, count, startTransition]);
  return built;
}
