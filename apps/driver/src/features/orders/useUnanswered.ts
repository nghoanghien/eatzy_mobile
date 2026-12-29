import { useCallback, useEffect, useRef } from "react";
import { sileo } from "@repo/app-ui";
import type { OrderResponse } from "@repo/types";

const ASK_AGAIN_MS = 4_000;
/** Going offline later than that has another reason. */
const RECENT_MS = 60_000;

/**
 * An offer that ran out: the server is asked for the outcome, also while the live connection is down, and the driver
 * hears why they are offline. The function that comes back is for an offer that was answered.
 */
export function useUnanswered(offer: OrderResponse | null, isOnline: boolean, onNews: () => void) {
  const last = useRef<{ id: number; deadline: number } | null>(null);
  const id = offer?.id;
  const expiresAt = offer?.driverOfferExpiresAt;

  useEffect(() => {
    if (!id || !expiresAt) return;
    const deadline = Date.parse(expiresAt);
    last.current = { id, deadline };
    let timer = setTimeout(
      function ask() {
        onNews();
        timer = setTimeout(ask, ASK_AGAIN_MS);
      },
      Math.max(0, deadline - Date.now()) + 1_000,
    );
    return () => {
      clearTimeout(timer);
      if (Date.now() >= deadline) setTimeout(onNews, 1_500);
    };
  }, [id, expiresAt, onNews]);

  useEffect(() => {
    const ranOut = last.current;
    if (isOnline || !ranOut) return;
    last.current = null;
    const late = Date.now() - ranOut.deadline;
    if (late >= 0 && late < RECENT_MS)
      sileo.info({
        title: "You are offline now",
        description: `Order #${ranOut.id} went to another driver because there was no answer in time.`,
      });
  }, [isOnline]);

  return useCallback(() => {
    last.current = null;
  }, []);
}
