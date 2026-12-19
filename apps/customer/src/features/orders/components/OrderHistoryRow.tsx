import React, { memo, useEffect, useState, useTransition } from "react";
import { View } from "react-native";
import type { OrderResponse } from "@repo/types";
import { DrawnWhenSeen } from "@repo/app-ui";
import OrderHistoryPoster, { POSTER_RATIO } from "./OrderHistoryPoster";

/** What fits on the screen. */
const AT_ONCE = 2;
const STEP_MS = 90;

interface OrderHistoryRowProps {
  orders: OrderResponse[];
  /** 0 for the first one. */
  index: number;
  cardWidth: number;
  gap: number;
  side: number;
  onPress: (order: OrderResponse) => void;
}

/**
 * A row of past orders on a tablet. All of the rows are there from the start, the ones further down as grey boxes that
 * become orders one after the other: however fast the list is scrolled, it never runs into empty space.
 */
export const OrderHistoryRow = memo(function OrderHistoryRow({
  orders,
  index,
  cardWidth,
  gap,
  side,
  onPress,
}: OrderHistoryRowProps) {
  const [isBuilt, setIsBuilt] = useState(index < AT_ONCE);
  const [, startTransition] = useTransition();
  useEffect(() => {
    if (isBuilt) return;
    const timer = setTimeout(() => startTransition(() => setIsBuilt(true)), 300 + (index - AT_ONCE) * STEP_MS);
    return () => clearTimeout(timer);
  }, [index, isBuilt, startTransition]);

  return (
    <DrawnWhenSeen style={{ flexDirection: "row", gap, paddingHorizontal: side, paddingBottom: gap }}>
      {orders.map((order) => (
        <View key={order.id} style={{ width: cardWidth }}>
          {isBuilt ? (
            <OrderHistoryPoster order={order} onPress={onPress} />
          ) : (
            <View className="w-full rounded-[40px] bg-gray-200" style={{ aspectRatio: POSTER_RATIO }} />
          )}
        </View>
      ))}
    </DrawnWhenSeen>
  );
});
