import React, { useEffect, useRef, useState } from "react";
import { ActivityIndicator, StyleSheet, Text, TextInput, View, type TextInputProps } from "react-native";
import type { ICustomerProfileDisplay } from "@repo/types";
import { Calendar, Check, Edit3, Home, MapPin, MotiView, Phone, User, X, type LucideIcon, Pressable } from "@repo/ui";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { sileo } from "@/components/DynamicIslandToast";
import { DatePickerPopover, parseDate, type Anchor } from "@/components/ui/DatePickerPopover";
import { FocusRing } from "@/components/ui/FocusRing";
import { useCustomerProfile } from "../../hooks/useCustomerProfile";
import { ProfileSubPage, type SubPageShell } from "../ProfileSubPage";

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
const GENDER_NAMES: Record<string, string> = {
  MALE: "Male",
  NAM: "Male",
  FEMALE: "Female",
  NỮ: "Female",
  OTHER: "Other",
  KHÁC: "Other",
};

const INSET_SHADOW = { boxShadow: "inset 0 0 20px rgba(0,0,0,0.03)" } as const;

const toForm = (p: ICustomerProfileDisplay): FormState => ({
  name: p.name,
  phone: p.phone,
  gender: p.gender || "",
  hometown: p.hometown || "",
  address: p.address || "",
  dateOfBirth: p.dateOfBirth || "",
});

interface PersonalInfoSectionProps {
  profile: ICustomerProfileDisplay;
  shell: SubPageShell;
}

/** View / edit the customer biography (name, phone, gender, birthday, hometown, address). */
export default function PersonalInfoSection({ profile, shell }: PersonalInfoSectionProps) {
  const insets = useSafeAreaInsets();
  const { updateProfile, isUpdating } = useCustomerProfile();
  const [isEditing, setIsEditing] = useState(false);
  const [form, setForm] = useState<FormState>(toForm(profile));
  const [dateAnchor, setDateAnchor] = useState<Anchor | null>(null);
  const dateRef = useRef<View>(null);

  // Compared by value: the parent builds a new `profile` object on every render
  const saved = JSON.stringify(toForm(profile));
  useEffect(() => setForm(JSON.parse(saved) as FormState), [saved]);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => setForm((f) => ({ ...f, [key]: value }));

  const handleCancel = () => {
    setForm(toForm(profile));
    setIsEditing(false);
  };

  const handleSave = () => {
    if (JSON.stringify(form) === saved) {
      sileo.warning({ title: "No changes", description: "You haven't made any changes to save." });
      setIsEditing(false);
      return;
    }
    updateProfile(
      {
        user: { name: form.name, phoneNumber: form.phone, gender: form.gender, address: form.address },
        date_of_birth: form.dateOfBirth || undefined,
        hometown: form.hometown,
      },
      { onSuccess: () => setIsEditing(false) },
    );
  };

  const shownDate = parseDate(profile.dateOfBirth);
  const formDate = parseDate(form.dateOfBirth);

  const footer = (
    <View className="flex-row items-center gap-3 p-4" style={{ paddingBottom: 16 + insets.bottom }}>
      {isEditing ? (
        <>
          <Pressable
            onPress={handleSave}
            disabled={isUpdating}
            className="flex-1 h-12 bg-[#1A1A1A] rounded-[20px] flex-row items-center justify-center gap-3 active:scale-95"
            style={{ opacity: isUpdating ? 0.5 : 1, boxShadow: "0 20px 25px -5px rgba(0,0,0,0.1)" }}
          >
            {isUpdating ? (
              <ActivityIndicator color="#fff" size="small" />
            ) : (
              <Check size={18} color="#fff" strokeWidth={3} />
            )}
            <Text className="text-white font-bold text-sm uppercase tracking-tight">Save Changes</Text>
          </Pressable>
          <Pressable
            onPress={handleCancel}
            accessibilityLabel="Cancel"
            className="w-[52px] h-[52px] bg-white border-2 border-slate-100 rounded-[20px] items-center justify-center active:scale-95"
            style={{ boxShadow: "0 1px 2px rgba(0,0,0,0.05)" }}
          >
            <X size={20} color="#9CA3AF" />
          </Pressable>
        </>
      ) : (
        <Pressable
          onPress={() => setIsEditing(true)}
          className="flex-1 h-[52px] bg-white border-2 border-slate-100 rounded-[20px] flex-row items-center justify-center gap-3 active:scale-95"
          style={{ boxShadow: "0 1px 2px rgba(0,0,0,0.05)" }}
        >
          <Edit3 size={16} color="#1A1A1A" strokeWidth={3} />
          <Text className="text-[#1A1A1A] font-bold text-sm uppercase tracking-tight">Edit Profile</Text>
        </Pressable>
      )}
    </View>
  );

  return (
    <ProfileSubPage {...shell} footer={footer}>
      <MotiView
        from={{ opacity: 0, translateY: 10 }}
        animate={{ opacity: 1, translateY: 0 }}
        transition={{ type: "timing", duration: 300 }}
        className="gap-5 px-1 mt-6"
      >
        <Field label="Full Name" isEditing={isEditing}>
          {isEditing ? (
            <Input icon={User} value={form.name} onChangeText={(v) => set("name", v)} />
          ) : (
            <Value icon={User} text={profile.name} />
          )}
        </Field>

        <Field label="Phone Number" isEditing={isEditing}>
          {isEditing ? (
            <Input icon={Phone} value={form.phone} onChangeText={(v) => set("phone", v)} keyboardType="phone-pad" />
          ) : (
            <Value icon={Phone} text={profile.phone || "Not updated"} />
          )}
        </Field>

        <Field label="Gender" isEditing={isEditing}>
          {isEditing ? (
            <GenderSwitch value={form.gender.toUpperCase()} onChange={(v) => set("gender", v)} />
          ) : (
            <View style={[styles.view, INSET_SHADOW]} className="h-14 flex-row items-center gap-4 px-5">
              <View
                className="w-7 h-7 rounded-lg bg-white border border-slate-100 items-center justify-center"
                style={{ boxShadow: "0 1px 2px rgba(0,0,0,0.05)" }}
              >
                <User size={16} color="#9CA3AF" />
              </View>
              <Text className="text-[#1A1A1A] font-bold text-base">
                {GENDER_NAMES[profile.gender?.toUpperCase() ?? ""] ?? "Not updated"}
              </Text>
            </View>
          )}
        </Field>

        <Field label="Date of Birth" isEditing={isEditing}>
          {isEditing ? (
            <Pressable
              ref={dateRef}
              onPress={() =>
                dateRef.current?.measureInWindow((x, y, width, height) => setDateAnchor({ x, y, width, height }))
              }
              style={[styles.edit, INSET_SHADOW]}
              className="h-[60px] flex-row items-center pl-12 pr-6"
            >
              <View style={styles.icon}>
                <Calendar size={18} color="#D1D5DB" />
              </View>
              <Text className={`flex-1 text-base font-bold ${formDate ? "text-gray-900" : "text-gray-300"}`}>
                {formDate
                  ? [formDate.day, formDate.month + 1, formDate.year].map((n) => String(n).padStart(2, "0")).join("/")
                  : "Choose date of birth"}
              </Text>
              {dateAnchor && formDate ? <X size={14} color="#9CA3AF" /> : null}
            </Pressable>
          ) : (
            <Value
              icon={Calendar}
              text={shownDate ? `${shownDate.month + 1}/${shownDate.day}/${shownDate.year}` : "Not updated"}
            />
          )}
        </Field>

        <Field label="Hometown" isEditing={isEditing}>
          {isEditing ? (
            <Input icon={Home} value={form.hometown} onChangeText={(v) => set("hometown", v)} />
          ) : (
            <Value icon={Home} text={profile.hometown || "Not updated"} />
          )}
        </Field>

        <Field label="Contact Address" isEditing={isEditing}>
          {isEditing ? (
            <Input icon={MapPin} value={form.address} onChangeText={(v) => set("address", v)} multiline />
          ) : (
            <View
              style={[styles.view, INSET_SHADOW]}
              className="rounded-[28px] min-h-[100px] flex-row items-start gap-4 p-5"
            >
              <View className="mt-1">
                <MapPin size={22} color="#9CA3AF" />
              </View>
              <Text className="flex-1 text-[#1A1A1A] font-bold text-base leading-[26px]">
                {profile.address || "Contact address not updated"}
              </Text>
            </View>
          )}
        </Field>
      </MotiView>

      <DatePickerPopover
        anchor={dateAnchor}
        value={form.dateOfBirth}
        onChange={(v) => set("dateOfBirth", v)}
        onClose={() => setDateAnchor(null)}
      />
    </ProfileSubPage>
  );
}

/** Label plus its box, which pops in when switching between viewing and editing. */
function Field({ label, isEditing, children }: { label: string; isEditing: boolean; children: React.ReactNode }) {
  return (
    <View>
      <Text className="text-[10px] uppercase font-bold text-gray-400 mb-1 px-1">{label}</Text>
      <MotiView
        key={isEditing ? "edit" : "view"}
        from={{ opacity: 0, scale: 0.98, translateY: 5 }}
        animate={{ opacity: 1, scale: 1, translateY: 0 }}
        transition={{ type: "timing", duration: 200 }}
      >
        {children}
      </MotiView>
    </View>
  );
}

function Value({ icon: Icon, text }: { icon: LucideIcon; text: string }) {
  return (
    <View style={[styles.view, INSET_SHADOW]} className="h-14 flex-row items-center gap-4 px-5">
      <Icon size={20} color="#9CA3AF" />
      <Text numberOfLines={1} className="flex-1 text-[#1A1A1A] font-bold text-base">
        {text}
      </Text>
    </View>
  );
}

function Input({ icon: Icon, multiline, ...props }: TextInputProps & { icon: LucideIcon }) {
  const [isFocused, setIsFocused] = useState(false);
  return (
    <View>
      <FocusRing isFocused={isFocused} radius={multiline ? 28 : 24} />
      <View
        style={[styles.edit, INSET_SHADOW, multiline && styles.multiline]}
        className={multiline ? undefined : "h-[60px] justify-center"}
      >
        <View style={[styles.icon, multiline && styles.iconTop]}>
          <Icon size={18} color="#9CA3AF" />
        </View>
        <TextInput
          {...props}
          multiline={multiline}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          textAlignVertical={multiline ? "top" : "center"}
          className={`text-base font-bold text-[#1A1A1A] pl-12 pr-6 ${multiline ? "py-5 min-h-[112px]" : "h-full"}`}
        />
      </View>
    </View>
  );
}

function GenderSwitch({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const [width, setWidth] = useState(0);
  const index = GENDERS.findIndex((g) => g.value === value);
  const cell = width / GENDERS.length;
  return (
    <View style={[styles.edit, INSET_SHADOW]} className="h-14 p-1">
      <View className="flex-1 flex-row" onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
        {index >= 0 && width > 0 && (
          <MotiView
            from={{ translateX: index * cell }}
            animate={{ translateX: index * cell }}
            transition={{ type: "spring", stiffness: 260, damping: 26 }}
            className="absolute top-0 bottom-0 bg-white rounded-xl border border-black/5"
            style={{ width: cell, boxShadow: "0 1px 2px rgba(0,0,0,0.05)" }}
          />
        )}
        {GENDERS.map((g, i) => (
          <Pressable key={g.value} onPress={() => onChange(g.value)} className="flex-1 items-center justify-center">
            <Text className={`text-[11px] font-bold ${i === index ? "text-black" : "text-gray-400"}`}>{g.label}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  view: { backgroundColor: "#F8FAFC", borderRadius: 24 },
  edit: { backgroundColor: "#F8FAFC", borderRadius: 24, borderWidth: 2, borderStyle: "dashed", borderColor: "#E5E7EB" },
  multiline: { borderRadius: 28 },
  icon: { position: "absolute", left: 18, top: 0, bottom: 0, justifyContent: "center" },
  iconTop: { top: 22, bottom: undefined },
});
