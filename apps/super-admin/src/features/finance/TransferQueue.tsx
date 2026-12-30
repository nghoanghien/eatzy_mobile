import React, { useState } from "react";
import { Text, View } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { EmptyState, ShimmerBox, useIdleReady, webTiming } from "@repo/app-ui";
import type { IncomingTransfer } from "@repo/types";
import { CircleCheck, Landmark, MotiView, Pressable, RefreshCw, useOverlayState } from "@repo/ui";
import { closable, dateTimeOf, Filled, Pager, Pill, Segmented, SheetBody, SheetFrame, vnd } from "@repo/app-ui/kit";
import { QueueButton } from "@/components/QueueButton";
import { TransferDetails } from "./TransferDetails";
import { purposeOf, transfersQuery, transferStatus, type TransferTab } from "./transfers";

/** Money that came in by bank transfer and could not be booked by itself, and the sheet to settle it. */
export function TransferQueue({ isButton }: { isButton?: boolean }) {
  const state = useOverlayState();
  const sheet = { ...closable(state), isPrepared: useIdleReady(3500) };
  const [tab, setTab] = useState<TransferTab>("NEEDS_REVIEW");
  const [page, setPage] = useState(0);
  const [open, setOpen] = useState<IncomingTransfer | null>(null);
  const review = useQuery(transfersQuery("NEEDS_REVIEW", 0)).data?.meta.total;
  const unknown = useQuery(transfersQuery("UNMATCHED", 0)).data?.meta.total;
  const { data, isError, isFetching, isPlaceholderData, refetch } = useQuery(transfersQuery(tab, page));
  // The last one of the last page may have been settled
  const pages = data?.meta.pages ?? 0;
  if (data && !isPlaceholderData && page > 0 && page >= pages) setPage(Math.max(0, pages - 1));
  // Not the rows of the other part while those of this one are on their way
  const rows = isPlaceholderData ? undefined : data?.result;

  const show = () => {
    setTab(!review && unknown ? "UNMATCHED" : "NEEDS_REVIEW");
    setPage(0);
    setOpen(null);
    state.setIsOpen(true);
  };
  const back = () => setOpen(null);

  return (
    <>
      <QueueButton
        icon={Landmark}
        label="Transfers to check"
        noun="transfer"
        total={review === undefined || unknown === undefined ? undefined : review + unknown}
        isSmall={isButton}
        onPress={show}
      />
      <SheetFrame sheet={sheet} title={open ? "Transfer" : "Bank Transfers"} onBack={open ? back : undefined}>
        <MotiView
          key={open ? "one" : "list"}
          from={{ opacity: 0, translateX: open ? 20 : -20 }}
          animate={{ opacity: 1, translateX: 0 }}
          transition={webTiming(200)}
          className="flex-1"
        >
          {open ? (
            <TransferDetails transfer={open} onDone={back} />
          ) : (
            <>
              <View className="px-3 pt-1">
                <Segmented
                  segments={[
                    { id: "NEEDS_REVIEW", label: "To check", count: review },
                    { id: "UNMATCHED", label: "Unknown", count: unknown },
                    { id: "ALL", label: "All" },
                  ]}
                  value={tab}
                  onChange={(next) => {
                    setTab(next);
                    setPage(0);
                  }}
                />
              </View>
              <SheetBody>
                <Filled>
                  <View className="gap-2">
                    {rows?.map((row) => (
                      <TransferRow key={row.id} row={row} onPress={setOpen} />
                    ))}
                    {rows || isError ? null : [0, 1, 2].map((i) => <RowShimmer key={i} />)}
                  </View>
                  {rows?.length === 0 ? (
                    <EmptyState
                      className="py-16"
                      icon={CircleCheck}
                      title={tab === "ALL" ? "No transfers yet" : "Nothing to settle"}
                      description={
                        tab === "ALL"
                          ? "What customers send by bank transfer will show up here."
                          : "Transfers with another amount or without a known code will show up here."
                      }
                    />
                  ) : null}
                  {isError && !rows ? (
                    <EmptyState
                      className="py-16"
                      icon={RefreshCw}
                      title="Could not load the transfers"
                      description="Check your connection and try again."
                      buttonText="Try again"
                      onButtonPress={() => void refetch()}
                    />
                  ) : null}
                  <Pager page={page} pages={pages} onChange={setPage} isBusy={isFetching} />
                </Filled>
              </SheetBody>
            </>
          )}
        </MotiView>
      </SheetFrame>
    </>
  );
}

const TransferRow = React.memo(function TransferRow({
  row,
  onPress,
}: {
  row: IncomingTransfer;
  onPress: (row: IncomingTransfer) => void;
}) {
  return (
    <Pressable
      onPress={() => onPress(row)}
      accessibilityRole="button"
      accessibilityLabel={`${vnd(row.amount)}, ${purposeOf(row)}`}
      className="gap-2 rounded-[28px] border border-gray-100/50 bg-white p-4 active:scale-[0.98]"
    >
      <View className="flex-row items-center justify-between gap-3">
        <Text className="text-base font-bold tracking-tight text-[#1A1A1A]">{vnd(row.amount)}</Text>
        <Pill {...transferStatus(row.status)} />
      </View>
      <Text numberOfLines={1} className="text-[13px] font-medium text-gray-600">
        {row.content || "Nothing written on it"}
      </Text>
      <View className="flex-row items-center justify-between gap-3">
        <Text className="text-xs font-semibold text-gray-400">{purposeOf(row)}</Text>
        <Text className="text-xs font-medium text-gray-400">{dateTimeOf(row.transferredAt ?? row.receivedAt)}</Text>
      </View>
    </Pressable>
  );
});

const RowShimmer = () => (
  <View className="gap-3 rounded-[28px] bg-white p-4">
    <View className="flex-row items-center justify-between">
      <ShimmerBox tone="gray100" className="h-4 w-28 rounded-md" />
      <ShimmerBox tone="gray100" className="h-5 w-20 rounded-full" />
    </View>
    <ShimmerBox tone="gray100" className="h-3 w-52 rounded-md" />
    <ShimmerBox tone="gray100" className="h-3 w-36 rounded-md" />
  </View>
);
