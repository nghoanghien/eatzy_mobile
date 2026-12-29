import { useCallback, useMemo } from "react";
import { useSystemFeed, useUnreadMessageCount } from "@repo/app-ui/chat";
import { useInbox } from "@repo/app-ui/inbox";
import type { OrderResponse } from "@repo/types";
import { useShowOrder } from "@/features/orders/hooks/useShowOrder";
import { noticesOf } from "./notices";

function useCustomerInbox() {
  const inbox = useInbox();
  const items = useMemo(() => noticesOf(inbox.items), [inbox.items]);
  return { ...inbox, items, unread: items.filter(({ readAt }) => readAt === null).length };
}

/** For the conversation with Eatzy. `orders` are the current ones. */
export function useCustomerFeed(orders: OrderResponse[]) {
  const show = useShowOrder();
  const openOrder = useCallback((orderId: number) => show(orderId, orders), [orders, show]);
  return useSystemFeed(useCustomerInbox(), openOrder);
}

/** What the bell counts: the messages of the drivers and those of Eatzy. */
export const useUnreadCount = () => useCustomerInbox().unread + useUnreadMessageCount();
