import React from "react";
import { Linking, Text, View } from "react-native";
import { ProfileMenuItem, ProfileSubPage } from "@repo/app-ui";
import { Lock, MapPin, ShieldCheck } from "@repo/ui";
import type { PageProps } from "./parts";
import { SUPPORT_PHONE, callSupport } from "./VehiclePage";

export function SecurityPage({ onBack }: PageProps) {
  return (
    <ProfileSubPage title="Security & Privacy" onBack={onBack}>
      <View className="mt-6 gap-1">
        <ProfileMenuItem
          icon={<MapPin size={20} color="#4B5563" />}
          label="Location access"
          subLabel="Choose when the app may use it"
          onPress={() => void Linking.openSettings()}
        />
        <ProfileMenuItem
          icon={<Lock size={20} color="#4B5563" />}
          label="Change password"
          subLabel={`Call ${SUPPORT_PHONE}`}
          onPress={callSupport}
        />
      </View>
      <View className="mt-6 flex-row gap-3 rounded-[28px] border border-lime-100 bg-lime-50 p-4">
        <ShieldCheck size={20} color="#65A30D" />
        <Text className="flex-1 text-[13px] font-medium leading-[19px] text-lime-800">
          Customers only see your name, your vehicle and your place on the map while you bring their order.
        </Text>
      </View>
    </ProfileSubPage>
  );
}
