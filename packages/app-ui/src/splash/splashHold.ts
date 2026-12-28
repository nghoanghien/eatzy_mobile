import { useLayoutEffect } from "react";

/** What the splash waits for. */
const holds = new Set<symbol>();

/** Keeps the splash as long as `isHeld`. */
export function useSplashHold(isHeld: boolean) {
  useLayoutEffect(() => {
    if (!isHeld) return;
    const hold = Symbol("splash");
    holds.add(hold);
    return () => void holds.delete(hold);
  }, [isHeld]);
}

let isGone = false;
const waiting = new Set<() => void>();

/** Whether what is built now is still behind the splash. */
export const isUnderSplash = () => !isGone;

/** To be called once nothing of the splash is left. */
export function splashGone() {
  if (isGone) return;
  isGone = true;
  waiting.forEach((start) => start());
  waiting.clear();
}

/**
 * Calls back `delay` after the splash has gone, or after now if it already has. For what is built ahead of a later tap:
 * under the splash all of it came together with the first page, which the user was then kept waiting for.
 * Returns how to give up.
 */
export function afterSplash(onTime: () => void, delay: number) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const start = () => void (timer = setTimeout(onTime, delay));
  if (isGone) start();
  else waiting.add(start);
  return () => {
    waiting.delete(start);
    clearTimeout(timer);
  };
}

const TICK_MS = 50;

/**
 * Calls back once nothing holds the splash: the first page is there. Not what it still loads, or builds with the answers
 * that come in: waiting for that kept the splash for two seconds more. By a timer, for React Native hands a page over to
 * the screen only when the task that rendered it has ended: asked any sooner, the splash left with nothing behind it.
 * Returns how to give up.
 */
export function whenBuilt(onBuilt: () => void) {
  let timer = setTimeout(function tick() {
    if (holds.size === 0) onBuilt();
    else timer = setTimeout(tick, TICK_MS);
  }, TICK_MS);
  return () => clearTimeout(timer);
}
