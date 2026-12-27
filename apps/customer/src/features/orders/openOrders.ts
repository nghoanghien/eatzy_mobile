import type { OrderResponse } from "@repo/types";
import { isTabletNow } from "@repo/app-ui";
import { useUIStore } from "@/store/uiStore";

/**
 * Deep-link hand-off (web: `sessionStorage.pending_open_order_id`): a notification tap can set
 * the order id before opening the orders so they land directly on that order's detail.
 */
export const pendingOpenOrder: { id: number | null; order?: OrderResponse | null } = { id: null };

/** Shows the current orders, or one of them: a page of its own on a phone, a drawer on a tablet. */
export function openOrders(orderId?: number, order?: OrderResponse | null) {
  const { isOrdersDrawerOpen, setOrdersDrawerOpen, askOrders } = useUIStore.getState();
  if (orderId) {
    pendingOpenOrder.id = orderId;
    pendingOpenOrder.order = order;
  }
  // The drawer may be open already, below the messages, with another order
  if (isTabletNow() && !isOrdersDrawerOpen) setOrdersDrawerOpen(true);
  else askOrders();
}

const isWhole = (order: OrderResponse) => !!order.restaurant && !!order.orderItems?.every((item) => item.dish);

/** Shows an order that was just placed, once the pages over the tabs are gone. */
export function showPlacedOrder(order: OrderResponse, goHome: () => void) {
  openOrders(order.id, isWhole(order) ? order : null);
  if (!isTabletNow()) return;
  const { setReopenOrders } = useUIStore.getState();
  // Going to another page closes the drawers, but there is none to go to when Home was right below
  setReopenOrders(true);
  goHome();
  setTimeout(() => setReopenOrders(false), 1500);
}
