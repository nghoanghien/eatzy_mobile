import { useEffect } from "react";
import { useSocket } from "../SocketProvider";

/** News about the orders of whoever is signed in: customers, stores and drivers have the same queue. */
export function useOrderNotifications(onReceive: (data: any) => void) {
  const { connected, subscribe } = useSocket();
  useEffect(
    () => (connected ? subscribe("/user/queue/orders", onReceive) : undefined),
    [connected, subscribe, onReceive],
  );
  return { connected };
}
