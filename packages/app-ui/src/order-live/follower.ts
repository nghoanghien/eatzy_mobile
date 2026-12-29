import type { LiveCard, LiveOrderPhone, News } from "../../modules/live-order";

/** What one app has to tell about its orders. */
export interface LiveRole<State> {
  /** Name of the app. */
  app: string;
  /** Asks the server. `before` is what it said the last time. */
  read: (before: State | null) => Promise<State>;
  /** The card for now, and what has happened since `before`: nothing on the first look. */
  describe: (before: State | null, now: State) => { card: LiveCard | null; news: News[] };
}

/** How long the last state of a card stays on the lock screen. */
const LAST_SECONDS = 60;

/**
 * Compares what the server says with the last time, and tells the phone. It has nothing to do with React, which stands
 * still on Android while the app is not on screen.
 */
export function makeFollower<State>(
  role: LiveRole<State>,
  phone: LiveOrderPhone,
  {
    isNewsWanted = () => true,
    onFirstCard,
  }: { isNewsWanted?: () => boolean; onFirstCard?: () => Promise<unknown> } = {},
) {
  let before: State | null = null;
  let card: LiveCard | null = null;
  let isShown = false;
  let isStopped = false;
  let isDirty = false;
  let running: Promise<void> | null = null;

  async function look() {
    const now = await role.read(before);
    if (isStopped) return;
    const { card: next, news } = role.describe(before, now);
    before = now;
    if (next && !card) {
      phone.setFollowing(true);
      await onFirstCard?.();
    }
    if (isNewsWanted()) for (const item of news) await phone.notify(item);
    // Tried again on every look: a new card can only be put up while the app is on screen
    if (next && (!isShown || JSON.stringify(next) !== JSON.stringify(card))) isShown = await phone.show(role.app, next);
    if (!next && card) {
      phone.setFollowing(false);
      await phone.end(card, LAST_SECONDS);
      isShown = false;
    }
    card = next;
    if (isStopped) await clear();
  }

  const clear = async () => {
    phone.setFollowing(false);
    await phone.end(null, 0);
  };

  /** Looks once more after the current look when it is called in the middle of one. Never throws. */
  function check(): Promise<void> {
    if (isStopped) return Promise.resolve();
    isDirty = true;
    running ??= (async () => {
      while (isDirty && !isStopped) {
        isDirty = false;
        // No connection for a moment: the next look tells everything since the last good one
        await look().catch(() => {});
      }
    })().finally(() => {
      running = null;
    });
    return running;
  }

  /** Signed out: nothing of it may stay on the phone. */
  function stop() {
    isStopped = true;
    void clear().catch(() => {});
  }

  return { check, stop };
}
