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

/** The time in which it fades away. */
const LEAVE_MS = 600;
let isGone = false;
const waiting = new Set<() => void>();

/** To be called as the splash starts to leave. */
export function splashLeaves() {
  if (isGone) return;
  setTimeout(() => {
    isGone = true;
    waiting.forEach((start) => start());
    waiting.clear();
  }, LEAVE_MS);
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
/** A tick this late means that something is being built. */
const LATE_MS = 60;
/** So many ticks in time, one after the other. */
const CALM_TICKS = 4;
/** A server that takes longer than this has its answers come in in sight. */
const PATIENCE_MS = 3000;

/**
 * Calls back once nothing holds the splash and the first page has been built, together with what it `isLoading`:
 * filled in in sight, it stood still for seconds. Returns how to give up.
 */
export function whenCalm(onCalm: () => void, isLoading: () => boolean) {
  let calm = 0;
  let last = Date.now();
  let freeSince = 0;
  let timer = setTimeout(function tick() {
    const time = Date.now();
    const isInTime = time - last < TICK_MS + LATE_MS;
    last = time;
    const isFree = holds.size === 0;
    if (!isFree) freeSince = 0;
    else if (freeSince === 0) freeSince = time;
    calm = isFree && isInTime && !isLoading() ? calm + 1 : 0;
    // Never right after a late tick: what was built then is not on the screen yet
    if (calm >= CALM_TICKS || (isFree && isInTime && time - freeSince > PATIENCE_MS)) onCalm();
    else timer = setTimeout(tick, TICK_MS);
  }, TICK_MS);
  return () => clearTimeout(timer);
}
