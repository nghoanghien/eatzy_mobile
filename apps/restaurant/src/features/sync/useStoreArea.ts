import { useCallback, useRef } from "react";
import { onlineManager, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRestaurantIdentity, useRestaurantSession } from "../auth";
import { createMenuWriteGate } from "../menu/writeGate";
import { restaurantSession } from "../../services/restaurant-api";
import { cancelled } from "../../services/restaurant-api/errors";

/** What belongs together in the store that is signed in, for `useAreaQuery` and `useAreaWrite`. */
export function useStoreArea(area: string) {
  const { epoch, status, user } = useRestaurantSession();
  const owner = useRestaurantIdentity().restaurant?.id;
  return {
    epoch,
    key: ["auth-restaurant", epoch, user?.id, owner, area] as const,
    isReady: status === "authenticated" && !!owner,
  };
}
type Area = ReturnType<typeof useStoreArea>;

const isCurrent = (epoch: number) => restaurantSession.getSnapshot().epoch === epoch;

/** Nothing of it is kept on the phone, and an answer that comes after signing out is thrown away. */
export function useAreaQuery<T>(
  area: Area,
  name: string,
  load: (signal: AbortSignal) => Promise<T>,
  { isWanted = true, staleTime = 0 } = {},
) {
  return useQuery({
    queryKey: [...area.key, name],
    queryFn: async ({ signal }) => {
      const data = await load(signal);
      if (!isCurrent(area.epoch)) throw cancelled();
      return data;
    },
    enabled: area.isReady && isWanted,
    staleTime,
    retry: false,
    refetchOnWindowFocus: false,
    meta: { persist: false, skipGlobalError: true },
  });
}

/** One change at a time; the area is read again after each, also after one that failed on the way. */
export function useAreaWrite(area: Area) {
  const client = useQueryClient();
  const { epoch } = area;
  const key = JSON.stringify(area.key);
  const gate = useRef<{ epoch: number; run: ReturnType<typeof createMenuWriteGate> } | null>(null);
  if (gate.current?.epoch !== epoch)
    gate.current = {
      epoch,
      run: createMenuWriteGate(
        () => isCurrent(epoch),
        () => onlineManager.isOnline(),
      ),
    };
  return useCallback(
    <T>(operation: () => Promise<T>, names?: readonly string[]) =>
      gate.current!.run(operation, async () => {
        const prefix = JSON.parse(key) as unknown[];
        await Promise.all(
          (names ?? [undefined]).map((name) =>
            client.invalidateQueries({ queryKey: name === undefined ? prefix : [...prefix, name] }),
          ),
        );
      }),
    [client, key],
  );
}
