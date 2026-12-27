/** Something that is built ahead of the tap that will show it. */
export interface Build {
  /** Not before this many milliseconds from now. */
  delay: number;
  /** Whether it belongs to what is on screen. Those go first. Asked each time, for the user moves on meanwhile. */
  isNear: () => boolean;
  start: () => void;
}

interface Waiting extends Build {
  due: number;
}

export interface QueuedBuild {
  /** It is there. */
  done: () => void;
  /** It is not wanted any more. */
  giveUp: () => void;
}

const TICK_MS = 100;
/** A tick this late means that JavaScript is still at work. */
const LATE_MS = 40;
/** So many ticks in time between two builds: what was built gets drawn, and whatever moves gets its frames. */
const CALM_TICKS = 4;
/** Nothing is built from a touch until this long after it: the answer to the tap, and the list that still rolls. */
const QUIET_MS = 1000;
/** Of somebody who never lets go for that long. */
const HURRIED_QUIET_MS = 300;
const PATIENCE_MS = 10000;
/** For one that never says it is done. */
const LIMIT_MS = 4000;

/**
 * One build after the other, with a rest in between and none while the user is at it. Each on a timer of its own they
 * came on top of each other: for six seconds after the splash nothing else got a turn.
 */
export function createBuildQueue() {
  const waiting = new Set<Waiting>();
  let current: Waiting | null = null;
  let limit: ReturnType<typeof setTimeout> | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let last = 0;
  let calm = 0;
  let isTouching = false;
  let touchedAt = -Infinity;

  function next(now: number) {
    let best: Waiting | null = null;
    let isBestNear = false;
    for (const build of waiting) {
      if (build.due > now) continue;
      const isNear = build.isNear();
      if (!best || (isNear && !isBestNear) || (isNear === isBestNear && build.due < best.due)) {
        best = build;
        isBestNear = isNear;
      }
    }
    return best;
  }

  function tick() {
    timer = undefined;
    const now = Date.now();
    calm = now - last > TICK_MS + LATE_MS ? 0 : calm + 1;
    if (current || waiting.size === 0) return;
    const build = calm >= CALM_TICKS && !isTouching ? next(now) : null;
    const quiet = build && now - build.due > PATIENCE_MS ? HURRIED_QUIET_MS : QUIET_MS;
    if (!build || now - touchedAt < quiet) return watch();
    waiting.delete(build);
    current = build;
    limit = setTimeout(() => finish(build), LIMIT_MS);
    build.start();
  }

  function watch() {
    if (timer !== undefined || current || waiting.size === 0) return;
    last = Date.now();
    timer = setTimeout(tick, TICK_MS);
  }

  function finish(build: Waiting) {
    if (current !== build) return;
    clearTimeout(limit);
    current = null;
    calm = 0;
    watch();
  }

  return {
    add(build: Build): QueuedBuild {
      const entry: Waiting = { ...build, due: Date.now() + build.delay };
      waiting.add(entry);
      watch();
      return {
        done: () => finish(entry),
        giveUp: () => {
          waiting.delete(entry);
          finish(entry);
        },
      };
    },
    touch(isDown: boolean) {
      isTouching = isDown;
      touchedAt = Date.now();
    },
  };
}
