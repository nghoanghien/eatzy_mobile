import { useCallback, useMemo } from "react";
import { useQueryClient, type QueryClient } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { orderApi } from "@repo/api";
import { isChatOpen } from "@repo/app-ui/chat";
import { INBOX_KEY } from "@repo/app-ui/inbox";
import { useOpenedOrder, useSocketOrderLive, type LiveRole } from "@repo/app-ui/order-live";
import { useOrderNotifications } from "@repo/socket";
import type { OrderResponse } from "@repo/types";
import { useUIStore } from "@/store/uiStore";
import { pendingOpenOrder } from "../components/CurrentOrdersDrawer";
import { CURRENT_KEY, fetchCurrentOrders, useCurrentOrders } from "../hooks/useCurrentOrders";
import { describeCustomer, isDone } from "./describeCustomer";

const stateOf = (orders?: OrderResponse[]) => orders?.map(({ id, orderStatus }) => `${id}${orderStatus}`).join();

const makeRole = (client: QueryClient): LiveRole<OrderResponse[]> => ({
  app: "customer",
  async read(before) {
    const current = await fetchCurrentOrders();
    // The pages say the same as the card
    if (stateOf(client.getQueryData(CURRENT_KEY)) !== stateOf(current)) client.setQueryData(CURRENT_KEY, current);
    // The list drops an order at its end, without a word on how it ended
    const gone = (before ?? []).filter((order) => !isDone(order) && !current.some(({ id }) => id === order.id));
    if (gone.length > 0) void client.invalidateQueries({ queryKey: ["orders", "history"] });
    const ended = await Promise.all(gone.map(async ({ id }) => (await orderApi.getOrderById(id)).data));
    return [...current, ...ended.filter((order) => !!order)];
  },
  describe: describeCustomer,
});

/** The orders of the customer on the lock screen, in the Dynamic Island and as notifications. */
export function CustomerLive() {
  const router = useRouter();
  const client = useQueryClient();
  const role = useMemo(() => makeRole(client), [client]);
  const { orders } = useCurrentOrders();
  useSocketOrderLive(role, { trigger: orders, isToldInFront: true });
  // The server keeps each notification before it sends it
  useOrderNotifications(useCallback(() => void client.invalidateQueries({ queryKey: INBOX_KEY }), [client]));
  useOpenedOrder((what, orderId) => {
    if (what === "chat") {
      if (!isChatOpen(orderId)) router.push({ pathname: "/messages", params: { orderId: String(orderId) } });
      return;
    }
    const { setOrdersDrawerOpen } = useUIStore.getState();
    const track = (order: OrderResponse | null) => {
      pendingOpenOrder.id = orderId;
      pendingOpenOrder.order = order;
      setOrdersDrawerOpen(true);
    };
    // The card stays for a while after the end of the order, which is then in the history
    fetchCurrentOrders().then(
      (current) => {
        const order = current.find(({ id }) => id === orderId);
        if (order) return track(order);
        setOrdersDrawerOpen(false);
        router.push("/order-history");
      },
      () => track(null),
    );
  });
  return null;
}
