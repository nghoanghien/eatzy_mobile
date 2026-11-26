import React, { useState } from "react";
import { Text, View } from "react-native";
import { useInfiniteQuery } from "@tanstack/react-query";
import { driverApi, isConflict, makeDriverKycSubmission } from "@repo/api";
import { sileo } from "@repo/app-ui";
import { getErrorMessage } from "@repo/lib";
import { Button, dateTimeOf, isOnPhone, uploadImage } from "@repo/app-ui/kit";
import type { DriverKycRevision, DriverProfile } from "@repo/types";
import { AlertTriangle, BadgeCheck, Clock, FileText, Pressable, type LucideIcon } from "@repo/ui";
import { FormFields } from "@/shared/form/FormFields";
import { issuesOf, type FormValues } from "@/shared/form/fields";
import { tellIncomplete } from "@/shared/tell";
import { DOCUMENTS, DOCUMENT_FIELDS, changesOf, draftOf } from "./documents";
import { ProfileDataPage, StatePill, type PageProps } from "./parts";
import { useMyProfile } from "./useMyProfile";

/** The documents that were approved stay in use until a change of them has been reviewed. */
export function DocumentsPage({ onBack }: PageProps) {
  const { profile, reload } = useMyProfile();
  // With the version that the changes are made to, even when a newer one is loaded meanwhile
  const [edited, setEdited] = useState<{ from: DriverProfile; draft: FormValues } | null>(null);
  const [showsAllIssues, setShowsAllIssues] = useState(false);
  const [isSending, setIsSending] = useState(false);

  const state = profile?.kycRevisionState;
  const pending = state?.pendingRevision;
  const isApproved = !!state && (state.legacyApproved || state.activeRevisionNumber > 0);
  const issues = edited ? issuesOf(DOCUMENT_FIELDS, edited.draft) : {};

  const close = () => {
    setEdited(null);
    setShowsAllIssues(false);
  };
  const send = async () => {
    if (!edited) return;
    if (Object.keys(issues).length) {
      setShowsAllIssues(true);
      return tellIncomplete();
    }
    const changes = changesOf(edited.from, edited.draft);
    if (!Object.keys(changes).length) return void sileo.warning({ title: "Nothing has changed" });
    setIsSending(true);
    try {
      for (const [id, value] of Object.entries(changes))
        if (typeof value === "string" && isOnPhone(value))
          changes[id] = (await uploadImage(value, `driver/${edited.from.id}`)) ?? null;
      await driverApi.submitKycRevision(edited.from.id, makeDriverKycSubmission(edited.from, changes));
      sileo.success({ title: "Sent for review", description: "Your approved documents stay in use until then." });
      close();
      void reload();
    } catch (error) {
      const hasChanged = isConflict(error);
      sileo.error({
        title: hasChanged ? "The documents have changed meanwhile" : "Could not send the changes",
        description: hasChanged
          ? "Cancel, look at the latest version and make your changes again."
          : getErrorMessage(error),
      });
      if (hasChanged) void reload();
    } finally {
      setIsSending(false);
    }
  };

  return (
    <ProfileDataPage
      title="Documents"
      onBack={() => {
        close();
        onBack();
      }}
      footer={
        edited ? (
          <View className="flex-row gap-3">
            <Button isWide={false} look="plain" label="Cancel" onPress={close} disabled={isSending} />
            <Button label="Send for review" onPress={() => void send()} isLoading={isSending} />
          </View>
        ) : (
          <Button
            isWide={false}
            label={pending ? "Edit what is waiting" : "Change documents"}
            disabled={!isApproved}
            onPress={() => profile && setEdited({ from: profile, draft: draftOf(profile) })}
          />
        )
      }
    >
      {(current) =>
        edited ? (
          <>
            {DOCUMENTS.map(({ title, fields }) => (
              <View key={title} className="gap-5 rounded-[32px] border border-gray-100 bg-white p-5">
                <Text className="text-lg font-bold tracking-tight text-[#1A1A1A]">{title}</Text>
                <FormFields
                  fields={fields}
                  values={edited.draft}
                  issues={issues}
                  showsAllIssues={showsAllIssues}
                  onChange={(id, value) => setEdited((old) => old && { ...old, draft: { ...old.draft, [id]: value } })}
                />
              </View>
            ))}
          </>
        ) : (
          <>
            <Notice
              icon={isApproved ? BadgeCheck : FileText}
              tone={isApproved ? "green" : "gray"}
              text={
                !isApproved
                  ? "Your application has to be approved before you can change documents."
                  : state.legacyApproved
                    ? "Your documents are approved."
                    : `Revision ${state.activeRevisionNumber} of your documents is approved.`
              }
            />
            {pending ? (
              <Notice
                icon={Clock}
                tone="amber"
                text={`Revision ${pending.revisionNumber} is awaiting review. Your approved documents remain in use.`}
              />
            ) : null}
            {isApproved && current.kycEligible === false ? (
              <Notice
                icon={AlertTriangle}
                tone="red"
                text="You cannot get new orders at the moment. Check whether a document has expired."
              />
            ) : null}
            <Revisions id={current.id} />
          </>
        )
      }
    </ProfileDataPage>
  );
}

const TONES = {
  green: { box: "border-lime-100 bg-lime-50", text: "text-lime-800", ink: "#65A30D" },
  amber: { box: "border-amber-100 bg-amber-50", text: "text-amber-800", ink: "#D97706" },
  red: { box: "border-red-100 bg-red-50", text: "text-red-700", ink: "#DC2626" },
  gray: { box: "border-gray-100 bg-white", text: "text-gray-600", ink: "#6B7280" },
} as const;

const Notice = ({ icon: Icon, tone, text }: { icon: LucideIcon; tone: keyof typeof TONES; text: string }) => (
  <View className={`flex-row gap-3 rounded-[28px] border p-4 ${TONES[tone].box}`}>
    <Icon size={20} color={TONES[tone].ink} />
    <Text className={`flex-1 text-[13px] font-medium leading-[19px] ${TONES[tone].text}`}>{text}</Text>
  </View>
);

/** What was sent in before, newest first. */
function Revisions({ id }: { id: number }) {
  const { data, isError, hasNextPage, isFetchingNextPage, fetchNextPage, refetch } = useInfiniteQuery({
    queryKey: ["auth", "driver-profile", id, "revisions"],
    initialPageParam: 0,
    queryFn: async ({ pageParam }) => (await driverApi.getKycHistory(id, pageParam)).data,
    getNextPageParam: (page, _all, at) => (page && at + 1 < page.meta.pages ? at + 1 : undefined),
    meta: { skipGlobalError: true },
  });
  const revisions = data?.pages.flatMap((page) => page?.result ?? []) ?? [];
  return (
    <View className="gap-3">
      <Text className="px-1 text-base font-bold text-[#1A1A1A]">Revision history</Text>
      {revisions.map((revision) => (
        <Revision key={revision.id} revision={revision} />
      ))}
      {isError ? (
        <TextButton label="Could not load them. Try again" onPress={() => void refetch()} />
      ) : hasNextPage ? (
        <TextButton label={isFetchingNextPage ? "Loading…" : "Show older ones"} onPress={() => void fetchNextPage()} />
      ) : data && revisions.length === 0 ? (
        <Text className="px-1 text-sm font-medium text-gray-400">Nothing has been sent in yet.</Text>
      ) : null}
    </View>
  );
}

const TextButton = ({ label, onPress }: { label: string; onPress: () => void }) => (
  <Pressable onPress={onPress} accessibilityRole="button" className="items-center rounded-3xl py-3 active:opacity-60">
    <Text className="text-sm font-bold text-gray-500">{label}</Text>
  </Pressable>
);

const Revision = ({ revision }: { revision: DriverKycRevision }) => (
  <View className="rounded-3xl border border-gray-100 bg-white p-4">
    <View className="flex-row items-center justify-between">
      <Text className="text-[15px] font-bold text-[#1A1A1A]">Revision {revision.revisionNumber}</Text>
      <StatePill status={revision.status} />
    </View>
    <Text className="mt-1 text-xs font-medium text-gray-400">Sent {dateTimeOf(revision.submittedAt)}</Text>
    {revision.reason ? (
      <Text className="mt-2 text-[13px] font-medium leading-[19px] text-gray-600">{revision.reason}</Text>
    ) : null}
  </View>
);
