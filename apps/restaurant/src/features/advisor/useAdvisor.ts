import { useCallback, useEffect, useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useIsPageVisible } from "@repo/app-ui";
import { restaurantApi } from "@/services/restaurant-api";
import type { Decision } from "@/services/restaurant-api/advisor";
import { useAreaQuery, useAreaWrite, useStoreArea } from "../sync/useStoreArea";

/** A briefing is written once a day. */
const FRESH_MS = 10 * 60_000;

export function useAdvisor() {
  const area = useStoreArea("advisor");
  const client = useQueryClient();
  const write = useAreaWrite(area);
  // Writing it takes the server a while, so it is not asked for before somebody looks
  const isVisible = useIsPageVisible();
  const [isSeen, setIsSeen] = useState(isVisible);
  useEffect(() => {
    if (isVisible) setIsSeen(true);
  }, [isVisible]);

  const briefing = useAreaQuery(area, "briefing", (signal) => restaurantApi.advisor.briefing(false, signal), {
    isWanted: isSeen,
    staleTime: FRESH_MS,
  });
  const { data } = briefing;
  // The numbers of the advice only exist once the briefing is written
  const stored = useAreaQuery(area, "stored", (signal) => restaurantApi.advisor.stored(signal), {
    isWanted: isSeen && !!data,
    staleTime: FRESH_MS,
  });
  const status = useAreaQuery(area, "status", (signal) => restaurantApi.advisor.status(signal), {
    isWanted: isSeen,
    staleTime: FRESH_MS,
  });

  const asOf = data?.asOf;
  const storedRows = stored.data;
  const storedByKey = useMemo(
    () => new Map(storedRows?.filter(({ key }) => key.startsWith(`${asOf}:`)).map((row) => [row.key, row])),
    [asOf, storedRows],
  );
  const todo = useMemo(
    () =>
      (data?.actions ?? [])
        .map((advice) => ({ ...advice, stored: storedByKey.get(`${asOf}:${advice.key}`) }))
        .filter(({ stored }) => !stored || stored.status === "PROPOSED"),
    [asOf, data, storedByKey],
  );

  const { refetch } = briefing;
  const { refetch: refetchStored } = stored;
  return {
    data,
    error: briefing.error,
    hasModel: status.data?.hasModel === true,
    todo,
    doneCount: (data?.actions.length ?? 0) - todo.length,
    decide: useCallback(
      (id: number, decision: Decision) => write(() => restaurantApi.advisor.decide(id, decision), ["stored"]),
      [write],
    ),
    reload: async () => {
      await refetch();
      await refetchStored();
    },
    /** Reads the figures of the store again, instead of the briefing of this morning. */
    writeAnew: async () => {
      client.setQueryData([...area.key, "briefing"], await restaurantApi.advisor.briefing(true));
      await refetchStored();
    },
  };
}

export type Advisor = ReturnType<typeof useAdvisor>;
