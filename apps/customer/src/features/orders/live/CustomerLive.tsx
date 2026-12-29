import { useCallback, useMemo } from "react";
import { useQueryClient, type QueryClient } from "@tanstack/react-query";
import { notificationApi, orderApi } from "@repo/api";
import { closeMessages, isChatOpen, openMessages } from "@repo/app-ui/chat";
import { INBOX_KEY } from "@repo/app-ui/inbox";
import { useOpenedOrder, usePush, useSocketOrderLive, type LiveRole } from "@repo/app-ui/order-live";
import { useOrderNotifications } from "@repo/socket";
import type { OrderResponse } from "@repo/types";
import { useMMKVBoolean } from "react-native-mmkv";
import { MESSAGES_KEY } from "@/features/socket/messagesKey";
import { stageOf } from "@/features/bank-transfer/awaitsTransfer";
import { CURRENT_KEY, fetchCurrentOrders, useCurrentOrders } from "../hooks/useCurrentOrders";
import { useShowOrder } from "../hooks/useShowOrder";
import { openOrders } from "../openOrders";
import { describeCustomer, isDone } from "./describeCustomer";

const stateOf = (orders?: OrderResponse[]) => orders?.map((order) => `${order.id}${stageOf(order)}`).join();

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
  const show = useShowOrder();
  const client = useQueryClient();
  const role = useMemo(() => makeRole(client), [client]);
  const { orders } = useCurrentOrders();
  useSocketOrderLive(role, { trigger: orders, isToldInFront: true });
  const [areMessagesWanted = true] = useMMKVBoolean(MESSAGES_KEY);
  usePush({ register: (token) => notificationApi.registerDevice("customer", token), areMessagesWanted });
  // The server keeps each notification before it sends it
  useOrderNotifications(useCallback(() => void client.invalidateQueries({ queryKey: INBOX_KEY }), [client]));
  useOpenedOrder((what, orderId) => {
    if (what === "chat") {
      if (!isChatOpen(orderId)) openMessages(orderId);
      return;
    }
    // The card stays for a while after the end of the order, which is then in the history
    fetchCurrentOrders().then(
      (current) => show(orderId, current),
      () => {
        closeMessages();
        openOrders(orderId);
      },
    );
  });
  return null;
}
