import { useEffect, useRef, useState } from "react";
import { useInfiniteQuery, useQuery, useQueryClient, onlineManager, type InfiniteData } from "@tanstack/react-query";
import { useIsPageVisible } from "@repo/app-ui";
import { restaurantApi, restaurantSession } from "../../services/restaurant-api";
import { cancelled } from "../../services/restaurant-api/errors";
import { useRestaurantIdentity, useRestaurantSession } from "../auth";
import { useFocusedReads } from "../sync/useFocusedReads";
import { createMenuWriteGate } from "../menu/writeGate";
import type { OwnerReviewPage } from "../../services/restaurant-api/reviews";

/** The first page, then all of them at once: to draw the list again after each one would hold up a tap. */
function reviewsOf({ pages }: InfiniteData<OwnerReviewPage>) {
  const last = pages.at(-1)?.meta;
  const shown = last && last.page < last.pages ? pages.slice(0, 1) : pages;
  return [...new Map(shown.flatMap((page) => page.result).map((review) => [review.id, review])).values()];
}

const NO_REVIEWS: OwnerReviewPage["result"] = [];

export function useRestaurantReviews() {
  const session = useRestaurantSession(),
    identity = useRestaurantIdentity(),
    client = useQueryClient();
  const owner = identity.restaurant?.id;
  const prefix = ["auth-restaurant", session.epoch, session.user?.id, owner, "reviews"] as const;
  const enabled = session.status === "authenticated" && Boolean(owner);
  const current = () => restaurantSession.getSnapshot().epoch === session.epoch;
  const guard = () => {
    if (!current()) throw cancelled();
  };
  const options = {
    retry: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    meta: { persist: false, skipGlobalError: true },
  } as const;
  const query = useInfiniteQuery({
    ...options,
    queryKey: [...prefix, "list"],
    initialPageParam: 1,
    enabled,
    queryFn: async ({ pageParam, signal }) => {
      guard();
      const result = await restaurantApi.reviews.mine(signal, pageParam);
      const page = {
        ...result,
        meta: {
          ...result.meta,
          pageSize: result.meta.pageSize ?? result.result.length,
        },
      };
      guard();
      return page;
    },
    getNextPageParam: ({ meta }) => (meta.page < meta.pages ? meta.page + 1 : undefined),
    select: reviewsOf,
  });
  // The page searches, sorts and counts on its own, for which it needs them all. Not before somebody looks at it: that
  // would hold up the first page of the app
  const isVisible = useIsPageVisible();
  const [isSeen, setIsSeen] = useState(isVisible);
  if (isVisible && !isSeen) setIsSeen(true);
  const { hasNextPage, isError, fetchNextPage } = query;
  useEffect(() => {
    if (!isSeen || !hasNextPage || isError) return;
    let isWanted = true;
    // Without `isFetching`, which would render the page before and after each one
    const loadRest = async () => {
      let hasMore = true;
      while (isWanted && hasMore) {
        const result = await fetchNextPage({ cancelRefetch: false });
        hasMore = result.hasNextPage && !result.isError;
      }
    };
    void loadRest();
    return () => {
      isWanted = false;
    };
  }, [isSeen, hasNextPage, isError, fetchNextPage]);
  const summary = useQuery({
    ...options,
    queryKey: [...prefix, "summary"],
    enabled,
    queryFn: async ({ signal }) => {
      guard();
      const data = await restaurantApi.reviews.summary(signal);
      guard();
      return data;
    },
  });
  const reconcile = async () => {
    if (current()) await client.refetchQueries({ queryKey: prefix, type: "active" }, { cancelRefetch: false });
  };
  // The summary is one small answer. All the reviews are only read again when it says that something changed
  useFocusedReads(enabled, session.epoch, async () => {
    if (!current()) return;
    const key = [...prefix, "summary"];
    const known = client.getQueryData(key);
    await client.refetchQueries({ queryKey: key, type: "active" }, { cancelRefetch: false });
    if (current() && known && client.getQueryData(key) !== known)
      await client.refetchQueries({ queryKey: [...prefix, "list"], type: "active" }, { cancelRefetch: false });
  });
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
  const [refreshing, setRefreshing] = useState(false);
  const refreshLock = useRef(false);
  const reply = async (id: number, text: string) =>
    gate.current.run(
      async () => {
        setPending(true);
        const result = await restaurantApi.reviews.reply(id, text);
        guard();
        return result;
      },
      async () => {
        try {
          await client.invalidateQueries({ queryKey: prefix });
        } finally {
          if (current()) setPending(false);
        }
      },
    );
  return {
    query,
    summary,
    pending,
    refreshing,
    reply,
    current,
    owner,
    epoch: session.epoch,
    reviews: query.data ?? NO_REVIEWS,
    error: identity.error ?? query.error,
    isLoading: identity.isLoading || query.isLoading,
    refresh: async () => {
      if (!current() || refreshLock.current) return;
      refreshLock.current = true;
      setRefreshing(true);
      try {
        await identity.refetch();
        await reconcile();
      } finally {
        refreshLock.current = false;
        if (current()) setRefreshing(false);
      }
    },
    loadMore: () => {
      if (current() && query.hasNextPage && !query.isFetching) void query.fetchNextPage();
    },
  };
}
