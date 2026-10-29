import { useEffect, useRef, useCallback } from "react";
import { AlertSound } from "@repo/lib/audio";
import { AUDIO_CONFIG } from "@repo/config";

export interface PendingOrderLike {
  id: string | number;
  status?: string;
}

export interface DetectNewPendingOrdersResult {
  hasNewOrders: boolean;
  newlyDetectedIds: (string | number)[];
  updatedSeenIds: Set<string | number>;
}

/**
 * Pure helper function to detect genuinely new incoming pending orders.
 * Deduplicates by order ID and treats the initial render batch as pre-existing (no false alarms).
 */
export function detectNewPendingOrders(
  orders: PendingOrderLike[],
  seenIds: Set<string | number>,
  isInitialLoad: boolean
): DetectNewPendingOrdersResult {
  const currentPendingOrders = orders.filter(
    (o) => !o.status || o.status === "pending"
  );
  const updatedSeenIds = new Set(seenIds);

  if (isInitialLoad) {
    // Initial load: mark all pre-existing pending orders as seen without triggering sound
    for (const order of currentPendingOrders) {
      updatedSeenIds.add(order.id);
    }
    return {
      hasNewOrders: false,
      newlyDetectedIds: [],
      updatedSeenIds,
    };
  }

  const newlyDetectedIds: (string | number)[] = [];
  for (const order of currentPendingOrders) {
    if (!updatedSeenIds.has(order.id)) {
      newlyDetectedIds.push(order.id);
      updatedSeenIds.add(order.id);
    }
  }

  return {
    hasNewOrders: newlyDetectedIds.length > 0,
    newlyDetectedIds,
    updatedSeenIds,
  };
}

export const RESTAURANT_NEW_ORDER_LOOP_KEY = "restaurant_new_order";

/**
 * Hook for Restaurant / KDS screens.
 * Plays a repeating chime for NEW incoming orders until confirmed or inspected.
 * Suppresses alert for pre-existing orders on initial load / app launch.
 */
export function useNewOrderAlert(orders: PendingOrderLike[]) {
  const isInitialLoadRef = useRef(true);
  const seenOrderIdsRef = useRef<Set<string | number>>(new Set());

  const stopAlert = useCallback(() => {
    AlertSound.stopLoop(RESTAURANT_NEW_ORDER_LOOP_KEY);
  }, []);

  useEffect(() => {
    const { hasNewOrders, updatedSeenIds } = detectNewPendingOrders(
      orders,
      seenOrderIdsRef.current,
      isInitialLoadRef.current
    );

    seenOrderIdsRef.current = updatedSeenIds;
    isInitialLoadRef.current = false;

    const remainingPendingCount = orders.filter(
      (o) => !o.status || o.status === "pending"
    ).length;

    if (hasNewOrders) {
      // Genuinely new order arrived: trigger loop alert with standard KDS ceiling (60s)
      AlertSound.startLoop("newOrder", {
        key: RESTAURANT_NEW_ORDER_LOOP_KEY,
        maxDurationMs: AUDIO_CONFIG.MAX_LOOP_DURATION_MS,
      });
    } else if (remainingPendingCount === 0) {
      // All pending orders have been handled: silence the alarm
      stopAlert();
    }
  }, [orders, stopAlert]);

  // Cleanup on unmount: always stop loop
  useEffect(() => {
    return () => {
      stopAlert();
    };
  }, [stopAlert]);

  return {
    stopAlert,
  };
}
