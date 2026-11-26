import { useEffect, useRef, type PropsWithChildren } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { sileo } from "@repo/app-ui";
import { restaurantSession } from "../../../services/restaurant-api";
import { bindSessionCache } from "../utils/session-cache";

export function RestaurantSessionBoundary({ children }: PropsWithChildren) {
  const client = useQueryClient();
  useEffect(() => bindSessionCache(restaurantSession, client), [client]);

  // After a logout it passes through "signing-out"
  const last = useRef(restaurantSession.getSnapshot().status);
  useEffect(
    () =>
      restaurantSession.subscribe(() => {
        const { status } = restaurantSession.getSnapshot();
        if (last.current === "authenticated" && status === "anonymous")
          sileo.error({ title: "Your session has expired", description: "Please log in again." });
        last.current = status;
      }),
    [],
  );
  return children;
}
