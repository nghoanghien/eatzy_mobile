import React, { forwardRef, memo, useCallback, useEffect, useImperativeHandle, useState, useTransition } from "react";
import type { OrderResponse } from "@repo/types";
import { Overlay, useOverlayClosing, useOverlayMoving, useOverlayState } from "@repo/ui";
import { useIdleReady } from "@repo/app-ui";
import { useOrderDetail } from "../../hooks/useOrderDetail";
import { ReviewPage } from "./ReviewPage";

/** After the order drawer, which leads here. */
const PREPARE_MS = 2600;
/** The page has come in by then. */
const BUILD_MS = 320;

export interface ReviewHandle {
  open: (order: OrderResponse) => void;
}

function Screen({ order, onBack }: { order: OrderResponse | null; onBack: () => void }) {
  const isClosing = useOverlayClosing();
  const isMoving = useOverlayMoving();
  const [isBuilt, setIsBuilt] = useState(false);
  const [, startTransition] = useTransition();
  useEffect(() => {
    if (isClosing || !order) return;
    const timer = setTimeout(() => startTransition(() => setIsBuilt(true)), BUILD_MS);
    return () => clearTimeout(timer);
  }, [isClosing, order, startTransition]);
  // Back to the shapes once it is out of sight
  const isAway = isClosing && !isMoving;
  useEffect(() => {
    if (isAway) setIsBuilt(false);
  }, [isAway]);

  const { order: latest, fetchOrder } = useOrderDetail();
  const orderId = order?.id;
  const refresh = useCallback(async () => {
    if (orderId) await fetchOrder(orderId);
  }, [orderId, fetchOrder]);
  return (
    <ReviewPage
      order={latest && latest.id === orderId ? latest : order}
      isBuilt={isBuilt}
      onBack={onBack}
      onRefresh={refresh}
    />
  );
}

/**
 * The reviews of an order on a phone, over everything else and built ahead: as a page of the navigator they came a good
 * half second after the tap.
 */
export const ReviewLayer = memo(
  forwardRef<ReviewHandle>(function ReviewLayer(_, ref) {
    const [order, setOrder] = useState<OrderResponse | null>(null);
    const { name, isOpen, setIsOpen } = useOverlayState();
    const close = useCallback(() => setIsOpen(false), [setIsOpen]);
    useImperativeHandle(ref, () => ({
      open: (next) => {
        setIsOpen(true);
        setOrder(next);
      },
    }));
    const isPrepared = useIdleReady(PREPARE_MS);
    return (
      <Overlay name={name} visible={isOpen} keepMounted={isPrepared} opaque animationType="page" onRequestClose={close}>
        <Screen order={order} onBack={close} />
      </Overlay>
    );
  }),
);
