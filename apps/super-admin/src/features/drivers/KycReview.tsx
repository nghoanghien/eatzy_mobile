import React, { useState } from "react";
import { Text, View } from "react-native";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { driverApi, driverKycFields, driverProfileError } from "@repo/api";
import { ShimmerBox, sileo } from "@repo/app-ui";
import type { DriverKycRevision, DriverProfile } from "@repo/types";
import { ArrowRight, FileClock, ImageWithFallback, RefreshCw, Pressable } from "@repo/ui";
import { Button } from "@/components/Button";
import { Card } from "@/components/Details";
import { TextField } from "@/components/Fields";
import { Pager } from "@/components/Pager";
import { Pill } from "@/components/Pill";
import { RoundButton } from "@/components/Sheet";
import { dateOf, dateTimeOf } from "@/shared/format";
import { documentStatus } from "@/shared/labels";
import { FIELD_NAMES, isImageField } from "./driver";

interface KycReviewProps {
  profileId: number;
  onReviewed: () => void;
  onView: (uri: string, label: string) => void;
}

const textOf = (value: unknown) => {
  const text = String(value ?? "--");
  return /^\d{4}-\d{2}-\d{2}/.test(text) ? dateOf(text) : text;
};

type Decision = "APPROVE" | "REJECT";

/**
 * The documents a driver sent in after having been approved. The approved ones stay in use until the new ones are
 * approved, so both are shown next to each other.
 */
export function KycReview({ profileId, onReviewed, onView }: KycReviewProps) {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(0);
  const [reason, setReason] = useState("");

  const profile = useQuery({
    queryKey: ["admin-kyc", "profile", profileId],
    queryFn: async () => {
      const { data } = await driverApi.getDriverProfileById(profileId);
      if (!data) throw new Error("Could not load the profile");
      return data;
    },
    // A decision is made about the version on screen: never an old one
    staleTime: 0,
    gcTime: 0,
  });
  const history = useQuery({
    queryKey: ["admin-kyc", "history", profileId, page],
    queryFn: async () => (await driverApi.getKycHistory(profileId, page)).data,
    placeholderData: keepPreviousData,
    staleTime: 0,
  });

  const pending = profile.data?.kycRevisionState?.pendingRevision;
  const review = useMutation({
    mutationFn: ({ revision, decision }: { revision: DriverKycRevision; decision: Decision }) =>
      driverApi.reviewKycRevision(profileId, revision.id, revision.lockVersion, decision, reason.trim() || undefined),
    onSuccess: (_, { decision }) => {
      sileo.success({ title: decision === "APPROVE" ? "Papers approved" : "Papers rejected" });
      void queryClient.invalidateQueries({ queryKey: ["admin-drivers"] });
      void queryClient.invalidateQueries({ queryKey: ["admin-kyc"] });
      onReviewed();
    },
    // Said below the buttons
    meta: { skipGlobalError: true },
  });

  const isLoading = profile.isPending;
  const hasFailed = profile.isError || history.isError;
  const failure = review.error ? driverProfileError(review.error) : null;
  const reload = () => {
    review.reset();
    void profile.refetch();
    void history.refetch();
  };
  const rows = history.data?.result ?? [];

  return (
    <Card
      title="Review New Papers"
      icon={FileClock}
      aside={
        <RoundButton icon={RefreshCw} label="Reload the latest version" onPress={reload} isBusy={profile.isFetching} />
      }
    >
      {isLoading ? (
        <View className="gap-2">
          <ShimmerBox tone="gray100" className="h-4 w-48 rounded-lg" />
          <ShimmerBox tone="gray100" className="h-3 w-32 rounded-lg" />
        </View>
      ) : hasFailed ? (
        <Text className="text-sm font-semibold text-red-600">
          Could not load the latest papers and history. Reload them before you review.
        </Text>
      ) : !pending ? (
        <Text className="text-sm font-medium text-gray-500">There are no papers to review.</Text>
      ) : (
        <View className="gap-4">
          <Text className="text-[13px] font-medium leading-5 text-gray-500">
            Version {pending.revisionNumber}. The old papers stay in use until this version is approved.
          </Text>
          <Differences profile={profile.data!} revision={pending} onView={onView} />
          <TextField
            label="Note"
            value={reason}
            onChangeText={setReason}
            maxLength={1000}
            multiline
            placeholder="Required when you reject"
            editable={!review.isPending}
          />
          {failure ? (
            <Text className="text-[13px] font-semibold text-red-600">
              {failure.conflict
                ? "This version just changed or was already reviewed. Reload to see the latest one."
                : failure.message}
            </Text>
          ) : null}
          <View className="flex-row gap-3">
            <Button
              look="danger"
              label="Reject"
              disabled={!reason.trim() || review.isPending}
              onPress={() => review.mutate({ revision: pending, decision: "REJECT" })}
            />
            <Button
              label="Approve"
              isLoading={review.isPending}
              onPress={() => review.mutate({ revision: pending, decision: "APPROVE" })}
            />
          </View>
        </View>
      )}

      {rows.length > 0 ? (
        <View className="mt-5 gap-3 border-t border-gray-100 pt-4">
          <Text className="text-[13px] font-bold text-gray-900">History</Text>
          {rows.map((row) => (
            <View key={row.id} className="flex-row items-start justify-between gap-3">
              <View className="flex-1">
                <Text className="text-[13px] font-bold text-gray-700">Version {row.revisionNumber}</Text>
                <Text className="text-xs font-medium leading-[18px] text-gray-400">
                  {row.reviewSource === "LEGACY_BASELINE"
                    ? "Approved earlier, reviewer unknown"
                    : dateTimeOf(row.submittedAt)}
                  {row.reason ? `\n${row.reason}` : ""}
                </Text>
              </View>
              <Pill {...documentStatus(row.status)} />
            </View>
          ))}
          <Pager page={page} pages={history.data?.meta.pages ?? 0} onChange={setPage} isBusy={history.isFetching} />
        </View>
      ) : null}
    </Card>
  );
}

/** Only the fields that are not the same, the one in use on the left. */
function Differences({
  profile,
  revision,
  onView,
}: {
  profile: DriverProfile;
  revision: DriverKycRevision;
  onView: KycReviewProps["onView"];
}) {
  const fields = driverKycFields.filter((field) => (profile[field] ?? null) !== (revision.documents[field] ?? null));
  if (fields.length === 0) {
    return <Text className="text-sm font-medium text-gray-500">The new version is the same as the one in use.</Text>;
  }
  const side = (field: string, value: unknown, isNew: boolean) => {
    const name = `${FIELD_NAMES[field] ?? field} (${isNew ? "new" : "in use"})`;
    const uri = isImageField(field) && value ? String(value) : null;
    return uri ? (
      <Pressable
        onPress={() => onView(uri, name)}
        accessibilityRole="imagebutton"
        accessibilityLabel={`Xem ${name}`}
        className={`h-24 flex-1 overflow-hidden rounded-2xl border-2 ${isNew ? "border-amber-300" : "border-gray-100"}`}
      >
        <ImageWithFallback source={uri} placeholderMode="horizontal" containerClassName="w-full h-full" />
      </Pressable>
    ) : (
      <View
        className={`min-h-[48px] flex-1 justify-center rounded-3xl px-4 py-2 ${isNew ? "bg-amber-50" : "bg-gray-50"}`}
      >
        <Text className={`text-[13px] font-semibold ${isNew ? "text-amber-900" : "text-gray-500"}`}>
          {textOf(value)}
        </Text>
      </View>
    );
  };
  return (
    <View className="gap-3">
      <View className="flex-row justify-between px-1">
        <Text className="text-[11px] font-bold uppercase text-gray-400">In use</Text>
        <Text className="text-[11px] font-bold uppercase text-amber-700">New version</Text>
      </View>
      {fields.map((field) => (
        <View key={field} className="gap-1.5">
          <Text className="ml-1 text-xs font-bold text-gray-700">{FIELD_NAMES[field] ?? field}</Text>
          <View className="flex-row items-center gap-2">
            {side(field, profile[field], false)}
            <ArrowRight size={14} color="#9CA3AF" />
            {side(field, revision.documents[field], true)}
          </View>
        </View>
      ))}
    </View>
  );
}
