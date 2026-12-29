import React from "react";
import { LiveSocket } from "@repo/app-ui/live";
import { CustomerLive } from "@/features/orders/live/CustomerLive";
import { GlobalMessageSubscriber } from "./GlobalMessageSubscriber";

export function SocketInitializer({ children }: { children: React.ReactNode }) {
  return (
    <LiveSocket>
      <GlobalMessageSubscriber />
      <CustomerLive />
      {children}
    </LiveSocket>
  );
}
