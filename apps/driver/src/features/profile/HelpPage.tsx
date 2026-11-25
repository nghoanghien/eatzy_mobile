import React from "react";
import { Linking, View } from "react-native";
import { ProfileMenuItem, ProfileSubPage } from "@repo/app-ui";
import { Mail, Phone } from "@repo/ui";
import type { PageProps } from "./parts";
import { SUPPORT_PHONE, callSupport } from "./VehiclePage";

const EMAIL = "driver-support@eatzy.com";

export function HelpPage({ onBack }: PageProps) {
  return (
    <ProfileSubPage title="Help Center" onBack={onBack}>
      <View className="mt-6 gap-1">
        <ProfileMenuItem
          icon={<Phone size={20} color="#4B5563" />}
          label="Hotline"
          subLabel={SUPPORT_PHONE}
          onPress={callSupport}
        />
        <ProfileMenuItem
          icon={<Mail size={20} color="#4B5563" />}
          label="Email"
          subLabel={EMAIL}
          onPress={() => void Linking.openURL(`mailto:${EMAIL}`).catch(() => {})}
        />
      </View>
    </ProfileSubPage>
  );
}
