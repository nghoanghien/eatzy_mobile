import React from "react";
import { Linking, StyleSheet, Text, View } from "react-native";
import { EmptyState } from "@repo/app-ui";
import { dateOf } from "@repo/app-ui/kit";
import type { VerificationStatus } from "@repo/types";
import { Bike, Calendar, FileText, Hash, ImageWithFallback, ShieldCheck, Tag, type LucideIcon } from "@repo/ui";
import { ProfileDataPage, StatePill, Value, type PageProps } from "./parts";

const TYPES: Record<string, string> = {
  MANUAL: "Manual motorbike",
  SCOOTER: "Scooter",
  ELECTRIC: "Electric motorbike",
  MOTORCYCLE: "Motorbike",
};
export const SUPPORT_PHONE = "1900 1234";
export const callSupport = () => void Linking.openURL(`tel:${SUPPORT_PHONE.replace(/\s/g, "")}`).catch(() => {});

export function VehiclePage({ onBack }: PageProps) {
  return (
    <ProfileDataPage title="Vehicle" onBack={onBack}>
      {(profile) =>
        profile.vehicle_license_plate || profile.vehicle_type ? (
          <>
            <View className="overflow-hidden rounded-[32px] bg-gray-100" style={styles.photo}>
              <ImageWithFallback
                src={profile.vehicle_photo ?? ""}
                placeholderMode="horizontal"
                className="h-full w-full"
                contentFit="cover"
              />
              <View className="absolute right-4 top-4">
                <StatePill status={profile.vehicle_photo_status} />
              </View>
            </View>
            <Value label="Type" icon={Bike} text={TYPES[profile.vehicle_type ?? ""] ?? profile.vehicle_type} />
            <Value label="License plate" icon={Hash} text={profile.vehicle_license_plate} />
            <Value
              label="Brand & model"
              icon={Tag}
              text={[profile.vehicle_brand, profile.vehicle_model].filter(Boolean).join(" ")}
            />
            <Value label="Year of manufacture" icon={Calendar} text={profile.vehicle_year} />
            <View className="gap-3">
              <Text className="px-1 text-base font-bold text-[#1A1A1A]">Legal documents</Text>
              <Paper icon={FileText} name="Vehicle registration" status={profile.vehicle_registration_status} />
              <Paper
                icon={ShieldCheck}
                name="Insurance"
                status={profile.vehicle_insurance_status}
                expiry={profile.vehicle_insurance_expiry}
              />
            </View>
          </>
        ) : (
          <EmptyState
            className="py-20"
            icon={Bike}
            title="Vehicle not registered"
            description={`Call ${SUPPORT_PHONE} to add the vehicle that you drive.`}
            buttonText="Call support"
            onButtonPress={callSupport}
          />
        )
      }
    </ProfileDataPage>
  );
}

interface PaperProps {
  icon: LucideIcon;
  name: string;
  status?: VerificationStatus;
  expiry?: string;
}

const Paper = ({ icon: Icon, name, status, expiry }: PaperProps) => (
  <View className="flex-row items-center gap-4 rounded-3xl border border-gray-100 bg-white p-4">
    <View className="h-11 w-11 items-center justify-center rounded-2xl bg-gray-100">
      <Icon size={20} color="#6B7280" />
    </View>
    <View className="flex-1">
      <Text className="text-[15px] font-bold text-[#1A1A1A]">{name}</Text>
      {expiry ? <Text className="mt-0.5 text-xs font-medium text-gray-400">Valid until {dateOf(expiry)}</Text> : null}
    </View>
    <StatePill status={status} />
  </View>
);

const styles = StyleSheet.create({ photo: { aspectRatio: 4 / 3 } });
