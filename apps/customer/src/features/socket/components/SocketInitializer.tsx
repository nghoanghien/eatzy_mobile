import React from "react";
import { LiveSocket } from "@repo/app-ui/live";
import { GlobalMessageSubscriber } from "./GlobalMessageSubscriber";

export function SocketInitializer({ children }: { children: React.ReactNode }) {
  return (
    <LiveSocket>
      <GlobalMessageSubscriber />
      {children}
    </LiveSocket>
  );
}
