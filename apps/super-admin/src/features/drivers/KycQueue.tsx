import React, { useState } from "react";
import { Text, View } from "react-native";
import { keepPreviousData, useMutation, useQuery } from "@tanstack/react-query";
import { driverApi } from "@repo/api";
import { EmptyState, ShimmerBox, useIdleReady } from "@repo/app-ui";
import type { DriverProfile } from "@repo/types";
import { ChevronRight, FileCheck2, FileClock, LoadingSpinner, Pressable, RefreshCw, useOverlayState } from "@repo/ui";
import { ago, closable, Pager, RoundButton, Sheet } from "@repo/app-ui/kit";
import { QueueButton } from "@/components/QueueButton";

const pendingQuery = (page: number) => ({
  queryKey: ["admin-kyc", "pending", page],
  queryFn: async () => (await driverApi.getPendingKycRevisions(page)).data ?? null,
  placeholderData: keepPreviousData,
  staleTime: 30_000,
});

interface KycQueueProps {
  onOpen: (profile: DriverProfile) => void;
  /** A button for the header, instead of a card over the list. */
  isButton?: boolean;
}

/** Number of drivers whose papers are to be looked at, and the sheet that lists them. */
export function KycQueue({ onOpen, isButton }: KycQueueProps) {
  const state = useOverlayState();
  const sheet = { ...closable(state), isPrepared: useIdleReady(3000) };
  const [page, setPage] = useState(0);
  const first = useQuery(pendingQuery(0));
  const { data, isError, isFetching, refetch } = useQuery(pendingQuery(page));
  const total = first.data?.meta.total ?? 0;

  const open = useMutation({
    mutationFn: async (id: number) => {
      const { data: profile } = await driverApi.getDriverProfileById(id);
      if (!profile) throw new Error("Could not load this profile. Reload the queue and try again.");
      return profile;
    },
    onSuccess: (profile) => {
      sheet.close();
      onOpen(profile);
    },
  });

  const show = () => {
    setPage(0);
    state.setIsOpen(true);
  };

  return (
    <>
      <QueueButton
        icon={FileClock}
        label="Papers to review"
        noun="driver"
        total={first.isPending ? undefined : total}
        isSmall={isButton}
        onPress={show}
      />

      <Sheet
        sheet={sheet}
        title="Review Queue"
        height="80%"
        aside={
          <RoundButton icon={RefreshCw} label="Reload the queue" onPress={() => void refetch()} isBusy={isFetching} />
        }
      >
        {(data?.result ?? []).map((row) => (
          <Pressable
            key={row.id}
            onPress={() => open.mutate(row.driverProfileId)}
            disabled={open.isPending}
            accessibilityRole="button"
            className="flex-row items-center gap-4 rounded-[28px] border border-gray-100/50 bg-white p-4 active:scale-[0.98]"
          >
            <View className="h-11 w-11 items-center justify-center rounded-2xl bg-amber-50">
              <FileClock size={19} color="#D97706" />
            </View>
            <View className="flex-1">
              <Text className="text-[15px] font-bold text-gray-900">Driver #{row.driverProfileId}</Text>
              <Text className="text-xs font-medium text-gray-400">
                Version {row.revisionNumber} · sent {ago(row.submittedAt)}
              </Text>
            </View>
            {open.isPending && open.variables === row.driverProfileId ? (
              <LoadingSpinner size={18} color="#78C841" />
            ) : (
              <ChevronRight size={18} color="#9CA3AF" />
            )}
          </Pressable>
        ))}
        {data || isError
          ? null
          : [0, 1, 2].map((i) => (
              <View key={i} className="flex-row items-center gap-4 rounded-[28px] bg-white p-4">
                <View className="h-11 w-11 rounded-2xl bg-gray-100" />
                <View className="flex-1 gap-2">
                  <ShimmerBox tone="gray100" className="h-4 w-32 rounded-md" />
                  <ShimmerBox tone="gray100" className="h-3 w-24 rounded-md" />
                </View>
              </View>
            ))}
        {data && data.result.length === 0 ? (
          <EmptyState
            className="py-16"
            icon={FileCheck2}
            title="Nothing left to review"
            description="New papers from drivers will show up here."
          />
        ) : null}
        {isError ? (
          <Text className="py-6 text-center text-sm font-semibold text-red-600">
            Could not load the queue. Please try again.
          </Text>
        ) : null}
        <Pager page={page} pages={data?.meta.pages ?? 0} onChange={setPage} isBusy={isFetching} />
      </Sheet>
    </>
  );
}
