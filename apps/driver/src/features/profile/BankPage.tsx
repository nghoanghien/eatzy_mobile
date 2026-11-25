import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { EmptyState } from "@repo/app-ui";
import { Building2, FileText, Landmark, ShieldCheck, User } from "@repo/ui";
import { ProfileDataPage, StatePill, Value, type PageProps } from "./parts";
import { SUPPORT_PHONE, callSupport } from "./VehiclePage";

/** Only the last four are shown, in groups of four. */
const masked = (number = "") =>
  (number.slice(0, -4).replace(/./g, "•") + number.slice(-4)).replace(/(.{4})(?=.)/g, "$1 ");

export function BankPage({ onBack }: PageProps) {
  return (
    <ProfileDataPage title="Bank Account" onBack={onBack}>
      {(profile) =>
        profile.bank_account_number ? (
          <>
            <View className="gap-8 overflow-hidden rounded-[32px] bg-[#1A1A1A] p-6" style={styles.card}>
              <View className="flex-row items-start justify-between">
                <View className="h-12 w-12 items-center justify-center rounded-2xl bg-white/10">
                  <Landmark size={24} color="#A3E635" />
                </View>
                <StatePill status={profile.bank_account_status} />
              </View>
              <View>
                <Text className="text-xl font-bold text-white">{profile.bank_name}</Text>
                <Text
                  accessibilityLabel={`Account ending in ${profile.bank_account_number.slice(-4)}`}
                  className="mt-2 text-2xl font-bold tracking-widest text-white"
                >
                  {masked(profile.bank_account_number)}
                </Text>
              </View>
              <Text className="text-sm font-bold uppercase tracking-wider text-white/60">
                {profile.bank_account_holder}
              </Text>
            </View>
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

const styles = StyleSheet.create({ card: { boxShadow: "0 12px 30px rgba(0,0,0,0.18)" } });
