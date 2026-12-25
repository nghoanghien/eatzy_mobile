import { useLayoutEffect } from "react";

/** What the splash waits for. */
const holds = new Set<symbol>();
let freeSince = 0;

/** Keeps the splash as long as `isHeld`. */
export function useSplashHold(isHeld: boolean) {
  useLayoutEffect(() => {
    if (!isHeld) return;
    const hold = Symbol("splash");
    holds.add(hold);
    return () => {
      holds.delete(hold);
      freeSince = Date.now();
    };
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
/** The answers of the server and their pictures keep coming in after the first page: they may do so in sight. */
const PATIENCE_MS = 1000;

/** Calls back once nothing holds the splash and the first page has been built. Returns how to give up. */
export function whenCalm(onCalm: () => void) {
  let calm = 0;
  let last = Date.now();
  let timer = setTimeout(function tick() {
    const time = Date.now();
    const isInTime = time - last < TICK_MS + LATE_MS;
    last = time;
    calm = holds.size === 0 && isInTime ? calm + 1 : 0;
    if (calm >= CALM_TICKS || (holds.size === 0 && time - freeSince > PATIENCE_MS)) onCalm();
    else timer = setTimeout(tick, TICK_MS);
  }, TICK_MS);
  return () => clearTimeout(timer);
}
