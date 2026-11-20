import React, { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, Text, TextInput, View } from "react-native";
import type { ICustomerProfileDisplay } from "@repo/types";
import { Calendar, Check, Edit3, Home, Mail, MapPin, MotiView, Phone, User, X } from "@repo/ui";
import { sileo } from "@/components/DynamicIslandToast";
import { useCustomerProfile } from "../../hooks/useCustomerProfile";

type FormState = {
  name: string;
  phone: string;
  gender: string;
  hometown: string;
  address: string;
  dateOfBirth: string;
};

const GENDERS = [
  { value: "MALE", label: "Male" },
  { value: "FEMALE", label: "Female" },
  { value: "OTHER", label: "Other" },
];

const toForm = (p: ICustomerProfileDisplay): FormState => ({
  name: p.name,
  phone: p.phone,
  gender: p.gender || "",
  hometown: p.hometown || "",
  address: p.address || "",
  dateOfBirth: p.dateOfBirth || "",
});

function Field({
  icon,
  label,
  children,
}: {
  icon: React.ReactNode;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <View className="bg-white rounded-[28px] p-4 border border-gray-100/50 flex-row items-start gap-3">
      <View className="w-10 h-10 rounded-2xl bg-lime-50 items-center justify-center">{icon}</View>
      <View className="flex-1 min-w-0">
        <Text className="text-[10px] font-black uppercase tracking-widest text-gray-400 mb-1">{label}</Text>
        {children}
      </View>
    </View>
  );
}

/** View / edit the customer biography (name, phone, gender, birthday, hometown, address). */
export default function PersonalInfoSection({ profile }: { profile: ICustomerProfileDisplay }) {
  const { updateProfile, isUpdating } = useCustomerProfile();
  const [isEditing, setIsEditing] = useState(false);
  const [form, setForm] = useState<FormState>(toForm(profile));

  useEffect(() => setForm(toForm(profile)), [profile]);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => setForm((f) => ({ ...f, [key]: value }));

  const handleCancel = () => {
    setForm(toForm(profile));
    setIsEditing(false);
  };

  const handleSave = () => {
    const original = toForm(profile);
    const hasChanges = (Object.keys(original) as (keyof FormState)[]).some((k) => original[k] !== form[k]);
    if (!hasChanges) {
      sileo.warning({ title: "No changes", description: "You haven't made any changes to save." });
      setIsEditing(false);
      return;
    }
    if (form.dateOfBirth && !/^\d{4}-\d{2}-\d{2}$/.test(form.dateOfBirth)) {
      sileo.error({ title: "Invalid date", description: "Use the format YYYY-MM-DD for your birthday." });
      return;
    }
    updateProfile(
      {
        user: { name: form.name, phoneNumber: form.phone, gender: form.gender, address: form.address },
        date_of_birth: form.dateOfBirth || undefined,
        hometown: form.hometown,
      },
      { onSuccess: () => setIsEditing(false) }
    );
  };

  const inputClass = (editable: boolean) =>
    `text-[15px] font-bold py-1 ${editable ? "text-[#1A1A1A] border-b border-lime-300" : "text-[#1A1A1A]"}`;

  return (
    <MotiView from={{ opacity: 0, translateY: 10 }} animate={{ opacity: 1, translateY: 0 }} className="gap-3">
      <View className="flex-row items-center justify-end gap-3">
        {isEditing ? (
          <>
            <Pressable
              onPress={handleSave}
              disabled={isUpdating}
              className="flex-row items-center gap-2.5 px-6 py-3 bg-[#1A1A1A] rounded-[24px] active:scale-95"
              style={{ opacity: isUpdating ? 0.5 : 1 }}
            >
              {isUpdating ? <ActivityIndicator color="#fff" size="small" /> : <Check size={18} color="#fff" strokeWidth={3} />}
              <Text className="text-white font-bold text-sm uppercase">Save Changes</Text>
            </Pressable>
            <Pressable onPress={handleCancel} className="w-12 h-12 bg-white border-2 border-slate-100 rounded-[24px] items-center justify-center active:scale-95">
              <X size={20} color="#9CA3AF" />
            </Pressable>
          </>
        ) : (
          <Pressable onPress={() => setIsEditing(true)} className="flex-row items-center gap-3 px-6 py-3 bg-white border-2 border-slate-100 rounded-[24px] active:scale-95">
            <Edit3 size={16} color="#1A1A1A" strokeWidth={3} />
            <Text className="text-[#1A1A1A] font-bold text-sm uppercase">Edit Profile</Text>
          </Pressable>
        )}
      </View>

      <Field icon={<User size={20} color="#65A30D" />} label="Full name">
        <TextInput value={form.name} onChangeText={(v) => set("name", v)} editable={isEditing} className={inputClass(isEditing)} />
      </Field>

      <Field icon={<Mail size={20} color="#65A30D" />} label="Email">
        <Text className="text-[15px] font-bold text-gray-400 py-1">{profile.email}</Text>
      </Field>

      <Field icon={<Phone size={20} color="#65A30D" />} label="Phone number">
        <TextInput
          value={form.phone}
          onChangeText={(v) => set("phone", v)}
          editable={isEditing}
          keyboardType="phone-pad"
          className={inputClass(isEditing)}
        />
      </Field>

      <Field icon={<User size={20} color="#65A30D" />} label="Gender">
        <View className="flex-row gap-2 mt-1">
          {GENDERS.map((g) => {
            const active = form.gender === g.value;
            return (
              <Pressable
                key={g.value}
                disabled={!isEditing}
                onPress={() => set("gender", g.value)}
                className={`px-4 py-2 rounded-full border ${active ? "bg-[#1A1A1A] border-[#1A1A1A]" : "bg-gray-50 border-gray-100"}`}
                style={{ opacity: !isEditing && !active ? 0.5 : 1 }}
              >
                <Text className={`text-xs font-bold ${active ? "text-white" : "text-gray-500"}`}>{g.label}</Text>
              </Pressable>
            );
          })}
        </View>
      </Field>

      <Field icon={<Calendar size={20} color="#65A30D" />} label="Date of birth (YYYY-MM-DD)">
        <TextInput
          value={form.dateOfBirth}
          onChangeText={(v) => set("dateOfBirth", v)}
          editable={isEditing}
          placeholder="1999-01-31"
          placeholderTextColor="#D1D5DB"
          keyboardType="numbers-and-punctuation"
          maxLength={10}
          className={inputClass(isEditing)}
        />
      </Field>

      <Field icon={<Home size={20} color="#65A30D" />} label="Hometown">
        <TextInput value={form.hometown} onChangeText={(v) => set("hometown", v)} editable={isEditing} className={inputClass(isEditing)} />
      </Field>

      <Field icon={<MapPin size={20} color="#65A30D" />} label="Address">
        <TextInput value={form.address} onChangeText={(v) => set("address", v)} editable={isEditing} multiline className={inputClass(isEditing)} />
      </Field>
    </MotiView>
  );
}
