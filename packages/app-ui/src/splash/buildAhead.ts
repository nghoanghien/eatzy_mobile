import { createBuildQueue, type Build, type QueuedBuild } from "@repo/lib";
import { afterSplash } from "./splashHold";

export type { QueuedBuild } from "@repo/lib";

const queue = createBuildQueue();

/** Its time starts when the splash has gone. */
export function queueBuild(build: Build): QueuedBuild {
  let queued: QueuedBuild | undefined;
  const giveUp = afterSplash(() => (queued = queue.add(build)), 0);
  return {
    done: () => queued?.done(),
    giveUp: () => {
      giveUp();
      queued?.giveUp();
    },
  };
}

const press = () => queue.touch(true);
const release = () => queue.touch(false);

/** For the view around the whole app: nothing is built ahead while the user is touching something. */
export const buildAheadTouches = { onTouchStart: press, onTouchEnd: release, onTouchCancel: release };
