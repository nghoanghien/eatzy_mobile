import { useRef, useState } from "react";
import { onlineManager, useQueryClient } from "@tanstack/react-query";
import {
  restaurantApi,
  restaurantSession,
} from "../../services/restaurant-api";
import { cancelled } from "../../services/restaurant-api/errors";
import { useRestaurantIdentity } from "../auth/hooks/useRestaurantIdentity";
import { useRestaurantSession } from "../auth/hooks/useRestaurantSession";
import { useFocusedReads } from "../sync/useFocusedReads";
import { createMenuWriteGate } from "../menu/writeGate";
import type { StorePatch } from "../../services/restaurant-api/store";
export function useRestaurantStore() {
  const session = useRestaurantSession(),
    identity = useRestaurantIdentity(),
    client = useQueryClient();
  const key = [
    "auth-restaurant",
    session.epoch,
    session.user?.id,
    "my-restaurant",
  ] as const;
  const current = () => restaurantSession.getSnapshot().epoch === session.epoch;
  const guard = () => {
    if (!current()) throw cancelled();
  };
  const gate = useRef({
    epoch: session.epoch,
    run: createMenuWriteGate(current, () => onlineManager.isOnline()),
  });
  if (gate.current.epoch !== session.epoch)
    gate.current = {
      epoch: session.epoch,
      run: createMenuWriteGate(current, () => onlineManager.isOnline()),
    };
  const [pending, setPending] = useState(false);
  useFocusedReads(
    session.status === "authenticated",
    session.epoch,
    async () => {
      if (current())
        await client.refetchQueries(
          { queryKey: key, exact: true, type: "active" },
          { cancelRefetch: false },
        );
    },
  );
  async function write(operation: () => Promise<unknown>) {
    return gate.current.run(
      async () => {
        setPending(true);
        await operation();
        guard();
        const latest = await restaurantApi.restaurant.getMine();
        guard();
        client.setQueryData(key, latest);
        return latest;
      },
      async () => {
        try {
          await client.invalidateQueries({ queryKey: key, exact: true });
        } finally {
          if (current()) setPending(false);
        }
      },
    );
  }
  return {
    ...identity,
    epoch: session.epoch,
    current,
    pending,
    save: (patch: StorePatch) =>
      write(() => restaurantApi.restaurant.updateMine(patch)),
    setOpen: (open: boolean) =>
      write(() => restaurantApi.restaurant.setOpen(open)),
  };
}
