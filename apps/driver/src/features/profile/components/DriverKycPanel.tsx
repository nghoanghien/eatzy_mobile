import React, { useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";
import {
  DRIVER_KYC_FIELDS,
  type DriverKycDocuments,
  type DriverKycField,
  type DriverKycRevision,
  type DriverProfileWithKyc,
} from "../data/mockProfileData";

interface DriverKycPanelProps {
  profile: DriverProfileWithKyc;
  onSaved: () => Promise<unknown>;
  onSubmitRevision?: (patch: DriverKycDocuments) => Promise<void>;
  onLoadHistory?: (page: number) => Promise<{ result: DriverKycRevision[]; pages: number }>;
}

/**
 * Port of web `DriverKycPanel.tsx`.
 * Uses local mock callbacks in Stage 1; ready to wire `driverApi.submitKycRevision` & `getKycHistory` in Stage 2.
 */
export default function DriverKycPanel({
  profile,
  onSaved,
  onSubmitRevision,
  onLoadHistory,
}: DriverKycPanelProps) {
  const [editing, setEditing] = useState<DriverProfileWithKyc | null>(null);
  const [draft, setDraft] = useState<Record<string, string | number | null>>({});
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [history, setHistory] = useState<DriverKycRevision[]>([]);
  const [historyLoaded, setHistoryLoaded] = useState(false);
  const [historyPage, setHistoryPage] = useState(0);
  const [historyPages, setHistoryPages] = useState(0);

  const state = profile.kycRevisionState;
  const pending = state?.pendingRevision;
  const approved = !!state && (state.legacyApproved || state.activeRevisionNumber > 0);

  const startEdit = () => {
    setEditing(profile);
    const initialDraft: Record<string, string | number | null> = {};
    for (const field of DRIVER_KYC_FIELDS) {
      const pendingVal = pending?.documents[field];
      const profileVal = profile[field] as string | number | undefined;
      initialDraft[field] = pending ? (pendingVal ?? null) : (profileVal ?? null);
    }
    setDraft(initialDraft);
    setMessage("");
  };

  const handleSave = async () => {
    if (!editing) return;
    setBusy(true);
    setMessage("");
    try {
      const before = editing.kycRevisionState?.pendingRevision?.documents;
      const patch: DriverKycDocuments = {};
      for (const field of DRIVER_KYC_FIELDS) {
        const baseline = before ? before[field] : ((editing[field] as string | number | undefined) ?? null);
        if (draft[field] !== baseline) {
          patch[field] = draft[field] ?? null;
        }
      }
      if (Object.keys(patch).length === 0) {
        setMessage("No document changes to submit.");
        return;
      }
      if (onSubmitRevision) {
        await onSubmitRevision(patch);
      }
      setEditing(null);
      await onSaved();
      setMessage("Changes submitted for review. Your approved profile remains active.");
    } catch (error: unknown) {
      const fallback = error instanceof Error ? error.message : "Unable to update the profile.";
      setMessage(fallback);
    } finally {
      setBusy(false);
    }
  };

  const handleLoadHistory = async (page: number) => {
    setBusy(true);
    setMessage("");
    try {
      if (onLoadHistory) {
        const response = await onLoadHistory(page);
        setHistory(response.result ?? []);
        setHistoryPages(response.pages ?? 0);
      } else {
        setHistory([]);
        setHistoryPages(0);
      }
      setHistoryPage(page);
      setHistoryLoaded(true);
    } catch {
      setMessage("Unable to load revision history. Please retry.");
    } finally {
      setBusy(false);
    }
  };

  const handleFieldChange = (field: DriverKycField, text: string) => {
    setDraft((current) => ({
      ...current,
      [field]:
        text === ""
          ? null
          : field === "vehicle_year"
            ? Number.isNaN(Number(text))
              ? current[field]
              : Number(text)
            : text,
    }));
  };

  return (
    <View
      accessibilityLabel="Document revisions"
      className="rounded-3xl bg-white p-5 gap-4 border border-gray-200"
    >
      <Text className="font-bold text-lg text-[#1A1A1A]">Document revisions</Text>

      <Text className="text-sm text-[#1A1A1A]">
        {approved
          ? `Approved profile: ${
              state?.legacyApproved ? "existing approval" : `revision ${state?.activeRevisionNumber}`
            }.`
          : "Complete your initial driver application before editing approved documents."}
      </Text>

      {pending ? (
        <View className="rounded-xl bg-amber-50 p-3">
          <Text className="text-sm text-[#1A1A1A]">
            Revision {pending.revisionNumber} is awaiting review. Your approved documents remain in use.
          </Text>
        </View>
      ) : null}

      {profile.kycEligible === false && approved ? (
        <Text className="text-sm text-red-700">
          Your active profile is currently ineligible for new jobs. Check document validity and account status.
        </Text>
      ) : null}

      {message ? <Text className="text-sm text-[#1A1A1A]">{message}</Text> : null}

      {!editing ? (
        <Pressable
          disabled={!approved || busy}
          onPress={startEdit}
          className={`self-start rounded-xl bg-black px-4 py-3 active:opacity-85 ${
            !approved || busy ? "opacity-50" : ""
          }`}
        >
          <Text className="text-sm font-medium text-white">
            {pending ? "Edit pending revision" : "Submit document changes"}
          </Text>
        </Pressable>
      ) : (
        <View className="gap-4">
          <Text className="text-sm text-[#1A1A1A]">
            Edit document URLs and details. Blank fields explicitly clear the value in this draft.
          </Text>

          <View className="gap-3">
            {DRIVER_KYC_FIELDS.map((field) => {
              const rawVal = draft[field];
              const strVal = rawVal === null || rawVal === undefined ? "" : String(rawVal);
              const isYear = field === "vehicle_year";
              const isDate = field.endsWith("expiry") || field.endsWith("_date");

              return (
                <View key={field} className="gap-1">
                  <Text className="text-sm text-[#1A1A1A]">
                    {field.replace(/_/g, " ")}
                  </Text>
                  <TextInput
                    editable={!busy}
                    value={strVal}
                    maxLength={255}
                    keyboardType={isYear ? "numeric" : "default"}
                    placeholder={isDate ? "YYYY-MM-DD" : ""}
                    placeholderTextColor="#9CA3AF"
                    onChangeText={(text) => handleFieldChange(field, text)}
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-[#1A1A1A] bg-white"
                  />
                </View>
              );
            })}
          </View>

          <View className="flex-row items-center gap-3">
            <Pressable
              disabled={busy}
              onPress={() => void handleSave()}
              className={`rounded-xl bg-black px-4 py-3 active:opacity-85 ${
                busy ? "opacity-50" : ""
              }`}
            >
              <Text className="text-sm font-medium text-white">
                {busy ? "Submitting…" : "Submit for review"}
              </Text>
            </Pressable>

            <Pressable
              disabled={busy}
              onPress={() => setEditing(null)}
              className="px-4 py-3 active:opacity-70"
            >
              <Text className="text-sm font-medium text-[#1A1A1A]">Cancel</Text>
            </Pressable>
          </View>
        </View>
      )}

      <View className="border-t border-gray-200 pt-3 gap-2">
        <Pressable
          disabled={busy}
          onPress={() => void handleLoadHistory(0)}
          className="self-start active:opacity-70"
        >
          <Text className="underline text-sm text-[#1A1A1A]">Load revision history</Text>
        </Pressable>

        {historyLoaded && history.length === 0 ? (
          <Text className="text-sm text-[#1A1A1A]">No revisions yet.</Text>
        ) : null}

        {history.map((revision) => (
          <Text key={revision.id} className="text-sm text-[#1A1A1A]">
            Revision {revision.revisionNumber}: {revision.status} ·{" "}
            {revision.reviewSource === "LEGACY_BASELINE"
              ? "Existing approval; historical reviewer unavailable"
              : new Date(revision.submittedAt).toLocaleString()}
            {revision.reason ? ` · ${revision.reason}` : ""}
          </Text>
        ))}

        {historyPages > 1 ? (
          <View className="flex-row items-center gap-4">
            <Pressable
              disabled={busy || historyPage === 0}
              onPress={() => void handleLoadHistory(historyPage - 1)}
              className={busy || historyPage === 0 ? "opacity-40" : ""}
            >
              <Text className="text-sm text-[#1A1A1A]">Previous</Text>
            </Pressable>
            <Text className="text-sm text-[#1A1A1A]">
              {historyPage + 1} / {historyPages}
            </Text>
            <Pressable
              disabled={busy || historyPage + 1 >= historyPages}
              onPress={() => void handleLoadHistory(historyPage + 1)}
              className={busy || historyPage + 1 >= historyPages ? "opacity-40" : ""}
            >
              <Text className="text-sm text-[#1A1A1A]">Next</Text>
            </Pressable>
          </View>
        ) : null}
      </View>
    </View>
  );
}
