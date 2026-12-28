import { driverApi } from "@repo/api";

/** Nobody waits longer than this to sign out. */
const PATIENCE_MS = 5000;

/**
 * Before the driver signs out, for it takes their session: the server would go on offering orders to somebody who is
 * no longer there. It refuses in the middle of a delivery, and never keeps anyone from signing out.
 */
export async function leaveDuty(
  isOnline: boolean,
  goOffline: () => Promise<unknown> = driverApi.goOffline,
  patience = PATIENCE_MS,
) {
  if (!isOnline) return;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const enough = new Promise<void>((done) => (timer = setTimeout(done, patience)));
  await Promise.race([goOffline().catch(() => {}), enough]);
  clearTimeout(timer);
}
