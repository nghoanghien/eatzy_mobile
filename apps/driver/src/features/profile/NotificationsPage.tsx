import React from "react";
import { Switch, Text, View } from "react-native";
import { useMMKVBoolean } from "react-native-mmkv";
import { ProfileHeading, ProfileMenuItem, ProfileSubPage } from "@repo/app-ui";
import { useAppSettingsStore } from "@repo/store";
import { Bell, Info, MessageCircle, ShoppingBag, ShieldAlert, Vibrate, Volume2, type LucideIcon } from "@repo/ui";
import type { PageProps } from "./parts";

export function NotificationsPage({ onBack }: PageProps) {
  const { soundEnabled, setSoundEnabled, hapticsEnabled, setHapticsEnabled } = useAppSettingsStore();
  const [isPush = true, setIsPush] = useMMKVBoolean("driver.notify.push");
  const [isOrders = true, setIsOrders] = useMMKVBoolean("driver.notify.orders");
  const [isMessages = true, setIsMessages] = useMMKVBoolean("driver.notify.messages");
  const [isSafety = true, setIsSafety] = useMMKVBoolean("driver.notify.safety");

  const row = (
    icon: LucideIcon,
    label: string,
    subLabel: string,
    value: boolean,
    onChange: (isOn: boolean) => void,
  ) => {
    const Icon = icon;
    return (
      <ProfileMenuItem
        icon={<Icon size={20} color="#4B5563" />}
        label={label}
        subLabel={subLabel}
        aside={
          <Switch
            value={value}
            onValueChange={onChange}
            accessibilityLabel={label}
            trackColor={{ true: "#A3E635", false: "#E5E7EB" }}
            thumbColor="#FFFFFF"
          />
        }
      />
    );
  };

  return (
    <ProfileSubPage title="Notifications" onBack={onBack}>
      <View className="mt-6 gap-8">
        <View>
          <ProfileHeading>Channels</ProfileHeading>
          <View className="gap-1">
            {row(Bell, "Push notifications", "Also while the app is closed", isPush, setIsPush)}
            {row(Volume2, "Sound", "Rings for a new order", soundEnabled, setSoundEnabled)}
            {row(Vibrate, "Vibration", "Together with the sound", hapticsEnabled, setHapticsEnabled)}
          </View>
        </View>
        <View>
          <ProfileHeading>Content</ProfileHeading>
          <View className="gap-1">
            {row(ShoppingBag, "New orders", "Orders near you", isOrders, setIsOrders)}
            {row(MessageCircle, "Customer messages", "About the order you carry", isMessages, setIsMessages)}
            {row(ShieldAlert, "Safety alerts", "Weather, traffic and your account", isSafety, setIsSafety)}
          </View>
        </View>
        <View className="flex-row gap-3 rounded-[28px] bg-gray-100 p-4">
          <Info size={18} color="#9CA3AF" />
          <Text className="flex-1 text-[13px] font-medium leading-[19px] text-gray-500">
            These settings only apply to this phone.
          </Text>
        </View>
      </View>
    </ProfileSubPage>
  );
}
