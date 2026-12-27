import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { EmptyState } from "@repo/app-ui";
import type { DriverProfile } from "@repo/types";
import { Building2, FileText, Landmark, ShieldCheck, User } from "@repo/ui";
import { ProfileDataPage, StatePill, Value, type PageProps } from "./parts";
import { SUPPORT_PHONE, callSupport } from "./VehiclePage";

/** Only the last four are shown, in groups of four. */
const masked = (number = "") =>
  (number.slice(0, -4).replace(/./g, "•") + number.slice(-4)).replace(/(.{4})(?=.)/g, "$1 ");

/** Looks like the card of a bank, in the greys of the app. */
function BankCard({ profile }: { profile: DriverProfile }) {
  const number = profile.bank_account_number ?? "";
  return (
    <View className="justify-between overflow-hidden rounded-[28px] bg-[#E3E5E8] p-6" style={styles.card}>
      <View pointerEvents="none" className="absolute -right-20 -top-24 h-64 w-64 rounded-full bg-white/30" />
      <View pointerEvents="none" className="absolute -bottom-32 -right-6 h-64 w-64 rounded-full bg-white/20" />
      <View className="flex-row items-center justify-between gap-3">
        <Text numberOfLines={1} className="flex-1 text-lg font-bold tracking-tight text-[#1A1A1A]">
          {profile.bank_name}
        </Text>
        <Landmark size={22} color="#6B7280" strokeWidth={2.2} />
      </View>
      <View className="gap-4">
        <Chip />
        <Text
          numberOfLines={1}
          adjustsFontSizeToFit
          accessibilityLabel={`Account ending in ${number.slice(-4)}`}
          className="text-[22px] font-bold tracking-[3px] text-[#1A1A1A]"
        >
          {masked(number)}
        </Text>
      </View>
      <View className="flex-row items-end justify-between gap-3">
        <View className="flex-1">
          <Text className="text-[10px] font-bold uppercase tracking-wider text-gray-500">Account holder</Text>
          <Text numberOfLines={1} className="mt-0.5 text-sm font-bold uppercase text-[#1A1A1A]">
            {profile.bank_account_holder}
          </Text>
        </View>
        <StatePill status={profile.bank_account_status} />
      </View>
    </View>
  );
}

/** The contacts at the left of every card. */
const Chip = () => (
  <View className="h-8 w-11 flex-row overflow-hidden rounded-lg border border-gray-400/60 bg-[#F3F4F6]">
    <View className="flex-1 justify-center border-r border-gray-400/60">
      <View className="h-px bg-gray-400/60" />
    </View>
    <View className="w-4" />
    <View className="flex-1 justify-center border-l border-gray-400/60">
      <View className="h-px bg-gray-400/60" />
    </View>
  </View>
);

export function BankPage({ onBack }: PageProps) {
  return (
    <ProfileDataPage title="Bank Account" onBack={onBack}>
      {(profile) =>
        profile.bank_account_number ? (
          <>
            <BankCard profile={profile} />
            <Value label="Account holder" icon={User} text={profile.bank_account_holder} />
            <Value label="Branch" icon={Building2} text={profile.bank_branch} />
            <Value label="Tax code" icon={FileText} text={profile.tax_code} />
            <View className="flex-row gap-3 rounded-[28px] border border-lime-100 bg-lime-50 p-4">
              <ShieldCheck size={20} color="#65A30D" />
              <Text className="flex-1 text-[13px] font-medium leading-[19px] text-lime-800">
                Eatzy never asks for your password or a one-time code. A change of your account is checked first.
              </Text>
            </View>
          </>
        ) : (
          <EmptyState
            className="py-20"
            icon={Landmark}
            title="No bank account yet"
            description={`Call ${SUPPORT_PHONE} to add the account that you get paid on.`}
            buttonText="Call support"
            onButtonPress={callSupport}
          />
        )
      }
    </ProfileDataPage>
  );
}

/** The shape that all bank cards have. */
const styles = StyleSheet.create({ card: { aspectRatio: 1.586, boxShadow: "0 8px 24px rgba(0,0,0,0.08)" } });
