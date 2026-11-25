import React, { useState } from "react";
import { Text, View } from "react-native";
import { sileo } from "@repo/app-ui";
import { Button } from "@repo/app-ui/kit";
import { Mail, MapPin, Pencil, Phone, ShieldCheck, User, X } from "@repo/ui";
import { FormFields } from "@/shared/form/FormFields";
import { atLeast, issuesOf, type FormField, type FormValues } from "@/shared/form/fields";
import { tellIncomplete } from "@/shared/tell";
import { ProfileDataPage, Value, type PageProps } from "./parts";
import { useMyProfile } from "./useMyProfile";

const GENDERS: Record<string, string> = { MALE: "Male", FEMALE: "Female", OTHER: "Other" };
const FIELDS: readonly FormField[] = [
  { kind: "text", id: "name", label: "Full name", autoCapitalize: "words", check: atLeast(2, "Enter your full name") },
  {
    kind: "text",
    id: "phoneNumber",
    label: "Phone number",
    keyboardType: "phone-pad",
    maxLength: 12,
    check: (value) => (/^(0|\+84)\d{9}$/.test(value.trim()) ? undefined : "This is not a phone number from Vietnam"),
  },
  {
    kind: "choice",
    id: "gender",
    label: "Gender",
    options: Object.entries(GENDERS).map(([value, label]) => ({ value, label })),
    isOptional: true,
  },
  { kind: "text", id: "address", label: "Address", placeholder: "Street, district, city", isOptional: true },
];

export function PersonalPage({ onBack }: PageProps) {
  const { profile, isSaving, save } = useMyProfile();
  /** The form is open while there is a draft. */
  const [draft, setDraft] = useState<FormValues | null>(null);
  const [showsAllIssues, setShowsAllIssues] = useState(false);
  const issues = draft ? issuesOf(FIELDS, draft) : {};

  const valuesOf = (): FormValues => {
    const { name = "", phoneNumber = "", gender = "", address = "" } = profile?.user ?? {};
    return { name, phoneNumber, gender, address };
  };
  const close = () => {
    setDraft(null);
    setShowsAllIssues(false);
  };
  const submit = async () => {
    if (!draft || !profile) return;
    if (Object.keys(issues).length) {
      setShowsAllIssues(true);
      return tellIncomplete();
    }
    const before = valuesOf();
    if (FIELDS.every(({ id }) => draft[id]?.trim() === before[id]))
      return void sileo.warning({ title: "Nothing has changed" });
    const user = { ...profile.user };
    for (const id of ["name", "phoneNumber", "gender", "address"] as const) user[id] = draft[id]?.trim();
    if (await save({ user }, "Your details were saved")) close();
  };

  return (
    <ProfileDataPage
      title="Personal Info"
      onBack={() => {
        close();
        onBack();
      }}
      footer={
        draft ? (
          <View className="flex-row gap-3">
            <Button isWide={false} look="plain" icon={X} label="Cancel" onPress={close} disabled={isSaving} />
            <Button label="Save changes" onPress={() => void submit()} isLoading={isSaving} />
          </View>
        ) : (
          <Button isWide={false} icon={Pencil} label="Edit profile" onPress={() => setDraft(valuesOf())} />
        )
      }
    >
      {({ user }) =>
        draft ? (
          <>
            <FormFields
              fields={FIELDS}
              values={draft}
              issues={issues}
              showsAllIssues={showsAllIssues}
              onChange={(id, value) => setDraft((old) => ({ ...old, [id]: value }))}
            />
            <Email text={user.email} />
          </>
        ) : (
          <>
            <Value label="Full name" icon={User} text={user.name} />
            <Value label="Phone number" icon={Phone} text={user.phoneNumber} />
            <Email text={user.email} />
            <Value label="Gender" icon={User} text={GENDERS[user.gender ?? ""]} />
            <Value label="Address" icon={MapPin} text={user.address} />
          </>
        )
      }
    </ProfileDataPage>
  );
}

/** It is what the driver signs in with, and cannot be changed here. */
const Email = ({ text }: { text: string }) => (
  <View>
    <Text className="mb-1 px-1 text-[10px] font-bold uppercase text-gray-400">Email</Text>
    <View className="h-14 flex-row items-center gap-4 rounded-3xl bg-gray-100 px-5">
      <Mail size={20} color="#9CA3AF" />
      <Text numberOfLines={1} className="flex-1 text-base font-bold text-gray-500">
        {text}
      </Text>
      <ShieldCheck size={18} color="#84CC16" />
    </View>
  </View>
);
