import React, { useEffect, useState } from "react";
import { ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { driverApi } from "@repo/api";
import { ShimmerBox, sileo, tabTarget, usePageSide } from "@repo/app-ui";
import { Button, ImageField, uploadImage } from "@repo/app-ui/kit";
import { getErrorMessage } from "@repo/lib";
import type { DriverProfile, VerificationStatus } from "@repo/types";
import { CheckCircle, Clock, MotiView } from "@repo/ui";
import { isApproved, myApplication } from "@/features/auth/application";
import { useLogout } from "@/features/auth/session";
import { FIRST_TAB } from "@/features/navigation/tabs";
import { StatePill } from "@/features/profile/parts";

type Field = keyof DriverProfile & string;
interface Paper {
  label: string;
  /** With `_status` and `_rejection_reason` behind it: what was decided about it. */
  name: string;
  photos: readonly { id: Field; label: string; ratio: number }[];
}
const CARD = 1.6;
const paperOf = (label: string, name: string, id: Field, ratio = CARD): Paper => ({
  label,
  name,
  photos: [{ id, label: "New photo", ratio }],
});
const PAPERS: readonly Paper[] = [
  {
    label: "National ID",
    name: "national_id",
    photos: [
      { id: "national_id_front", label: "Front of the ID", ratio: CARD },
      { id: "national_id_back", label: "Back of the ID", ratio: CARD },
    ],
  },
  paperOf("Portrait", "profile_photo", "profile_photo", 1),
  paperOf("Driving license", "driver_license", "driver_license_image"),
  paperOf("Vehicle registration", "vehicle_registration", "vehicle_registration_image"),
  paperOf("Insurance", "vehicle_insurance", "vehicle_insurance_image"),
  paperOf("Vehicle photo", "vehicle_photo", "vehicle_photo", 4 / 3),
  paperOf("Criminal record", "criminal_record", "criminal_record_image", 3 / 4),
  paperOf("Bank account", "bank_account", "bank_account_image"),
];

const KEY = ["auth", "application"] as const;

const HEADINGS = {
  ready: ["You Are Approved", "Everything is in order. You can go online and take orders."],
  refused: ["New Photos Needed", "Some of your documents were refused. Read why below, and send new photos of them."],
  waiting: [
    "Application in Review",
    "An administrator checks your documents. This page shows the result as soon as it is there: come back any time.",
  ],
} as const;

interface RefusedProps {
  paper: Paper;
  application: DriverProfile;
  /** With the new photos, as addresses on the phone. */
  onSend: (photos: Partial<Record<Field, string>>) => Promise<void>;
}

/** New photos for a paper that was refused. They go together: the first one that arrives puts it in review again. */
function Refused({ paper: { name, photos }, application, onSend }: RefusedProps) {
  const [chosen, setChosen] = useState<Partial<Record<Field, string>>>({});
  const [isSending, setIsSending] = useState(false);
  const reason = application[`${name}_rejection_reason` as Field] as string | null | undefined;
  const send = async () => {
    setIsSending(true);
    await onSend(chosen);
    setIsSending(false);
  };
  return (
    <>
      {reason ? <Text className="px-1 text-[13px] font-bold text-red-600">{reason}</Text> : null}
      {photos.map(({ id, label, ratio }) => (
        <ImageField
          key={id}
          label={label}
          uri={chosen[id] ?? String(application[id] ?? "")}
          ratio={ratio}
          onChange={(uri) => uri && setChosen((before) => ({ ...before, [id]: uri }))}
        />
      ))}
      <View className="flex-row">
        <Button
          label={isSending ? "Sending…" : "Send Again"}
          disabled={isSending || Object.keys(chosen).length === 0}
          onPress={() => void send()}
        />
      </View>
    </>
  );
}

/** Where an applicant waits: what was decided so far, and another photo for what was refused. */
export function PendingReviewScreen() {
  const insets = useSafeAreaInsets();
  const side = usePageSide(520, 16);
  const client = useQueryClient();
  const logout = useLogout();
  const { data: application, isError } = useQuery({
    queryKey: KEY,
    queryFn: myApplication,
    refetchInterval: 8_000,
    meta: { skipGlobalError: true },
  });
  const isReady = !!application && isApproved(application);
  const isRefused = PAPERS.some(({ name }) => application?.[`${name}_status` as Field] === "REJECTED");
  const [title, text] = HEADINGS[isRefused ? "refused" : isReady ? "ready" : "waiting"];

  useEffect(() => {
    if (application === null) router.replace("/register");
  }, [application]);

  const replace = async (photos: Partial<Record<Field, string>>) => {
    if (!application) return;
    try {
      const sent = await Promise.all(
        Object.entries(photos).map(async ([id, uri]) => [id, await uploadImage(uri, "driver")] as const),
      );
      await driverApi.updateDriverProfile({ id: application.id, ...Object.fromEntries(sent) });
      await client.invalidateQueries({ queryKey: KEY });
      sileo.success({ title: "Photos sent again", description: "An administrator will look at them." });
    } catch (error) {
      sileo.error({ title: "Could not send the photos", description: getErrorMessage(error) });
    }
  };
  const start = () => {
    tabTarget.set(FIRST_TAB);
    router.replace("/home");
  };

  return (
    <View className="flex-1 bg-[#F7F7F7]">
      <StatusBar style="dark" />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingTop: insets.top + 32, paddingHorizontal: side, paddingBottom: 24 }}
      >
        <MotiView
          key={isReady ? "ready" : "waiting"}
          from={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ type: "spring", stiffness: 300, damping: 20 }}
          className={`h-20 w-20 items-center justify-center self-center rounded-full ${isReady ? "bg-lime-500" : "bg-[#1A1A1A]"}`}
          style={{ boxShadow: "0 20px 50px rgba(120,200,65,0.3)" }}
        >
          {isReady ? (
            <CheckCircle size={40} color="#FFFFFF" strokeWidth={2.5} />
          ) : (
            <Clock size={38} color="#A3E635" strokeWidth={2.5} />
          )}
        </MotiView>
        <Text className="mt-6 text-center text-3xl font-black tracking-tight text-[#1A1A1A]">{title}</Text>
        <Text className="mt-2 px-4 text-center text-sm font-medium leading-5 text-gray-500">{text}</Text>
        {isError ? (
          <Text className="mt-4 text-center text-sm font-bold text-red-600">
            Could not reach the server. Trying again…
          </Text>
        ) : null}
        <View className="mt-8 gap-3">
          {application
            ? PAPERS.map((paper) => {
                const status = application[`${paper.name}_status` as Field] as VerificationStatus | undefined;
                return (
                  <View key={paper.name} className="gap-4 rounded-[28px] border border-gray-100 bg-white p-4">
                    <View className="flex-row items-center justify-between px-1">
                      <Text className="text-[15px] font-bold text-[#1A1A1A]">{paper.label}</Text>
                      <StatePill status={status ?? "PENDING"} />
                    </View>
                    {status === "REJECTED" ? (
                      <Refused paper={paper} application={application} onSend={replace} />
                    ) : null}
                  </View>
                );
              })
            : PAPERS.map(({ name }) => <ShimmerBox key={name} tone="gray100" className="h-16 rounded-[28px]" />)}
        </View>
      </ScrollView>
      <View className="flex-row gap-3 pt-3" style={{ paddingHorizontal: side, paddingBottom: insets.bottom + 16 }}>
        {isReady ? (
          <Button label="Start Driving" onPress={start} />
        ) : (
          <Button label="Log out" look="plain" onPress={() => void logout()} />
        )}
      </View>
    </View>
  );
}
