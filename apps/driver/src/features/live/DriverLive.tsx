import { useMemo, useRef } from "react";
import { driverApi, notificationApi, orderApi } from "@repo/api";
import { closeMessages, isChatOpen, openMessages } from "@repo/app-ui/chat";
import { useOpenedOrder, usePush, useSocketOrderLive, type LiveRole } from "@repo/app-ui/order-live";
import { openTab } from "@/features/navigation/openTab";
import { isOnlineStatus, useDriverStatus } from "@/features/online/useDriverStatus";
import { sortOut } from "@/features/orders/driverOrder";
import { useCommissionRate } from "@/features/orders/useCommissionRate";
import { fetchLiveOrders, useLiveOrders } from "@/features/orders/useLiveOrders";
import { describeDriver, type DriverState } from "./describeDriver";

/** The work of the driver on the lock screen, in the Dynamic Island and as notifications. */
export function DriverLive() {
  const { status } = useDriverStatus();
  const { active, offer } = useLiveOrders();
  const commissionRate = useRef(0);
  commissionRate.current = useCommissionRate();
  const role = useMemo<LiveRole<DriverState>>(
    () => ({
      app: "driver",
      async read(before) {
        const isOnline = isOnlineStatus((await driverApi.getMyDriverStatus()).data?.status);
        const orders = isOnline ? await fetchLiveOrders() : [];
        const last = before ? sortOut(before.orders).active : null;
        const isGone = !!last && !orders.some(({ id }) => id === last.id);
        const ended = isGone ? (await orderApi.getOrderById(last.id)).data : null;
        return { isOnline, orders, commissionRate: commissionRate.current, ended };
      },
      describe: describeDriver,
    }),
    [],
  );
  // On screen the app rings and shows the offer itself
  useSocketOrderLive(role, { trigger: `${status} ${active?.id} ${active?.orderStatus} ${offer?.id}` });
  usePush({ register: (token) => notificationApi.registerDevice("driver", token), isAskedAtOnce: true });
  useOpenedOrder((what, orderId) => {
    if (what === "chat") {
      if (!isChatOpen(orderId)) openMessages(orderId);
      return;
    }
    closeMessages();
    openTab("home");
  });
  return null;
}
