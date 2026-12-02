import React from "react";
import { Linking, Text, View } from "react-native";
import { Button, Sheet } from "@repo/app-ui/kit";
import { MapPin, Moon, Route, ShieldCheck, type LucideIcon } from "@repo/ui";

const REASONS: { icon: LucideIcon; title: string; text: string }[] = [
  {
    icon: Route,
    title: "Why",
    text: "Customers follow their order live, and you are offered the orders nearest to you.",
  },
  {
    icon: Moon,
    title: "When",
    text: "Only while you are online or on a delivery, also with the screen off or another app such as Google Maps open.",
  },
  { icon: ShieldCheck, title: "What not", text: "Your location is never used for ads and never sold to anyone." },
];

interface LocationSheetProps {
  isOpen: boolean;
  /** The phone does not ask any more: only its settings can change it. */
  isBlocked: boolean;
  onAgree: () => Promise<void>;
  onLater: () => void;
}

/** Both app stores want this to be said before the phone asks for the location in the background. */
export function LocationSheet({ isOpen, isBlocked, onAgree, onLater }: LocationSheetProps) {
  return (
    <Sheet
      sheet={{ isOpen, close: onLater }}
      title="Your location"
      icon={MapPin}
      height="68%"
      footer={
        <View className="flex-1 gap-2">
          <Button
            isWide={false}
            label={isBlocked ? "Open settings" : "I understand and agree"}
            onPress={() => void (isBlocked ? Linking.openSettings() : onAgree().catch(() => {}))}
          />
          <Button isWide={false} look="plain" label="Later, only while the app is open" onPress={onLater} />
        </View>
      }
    >
      <Text className="px-1 text-[15px] font-medium leading-[22px] text-gray-500">
        {isBlocked
          ? "Your phone does not let Eatzy Driver use your location all the time. Choose “Allow all the time” in its settings to get orders with the screen off."
          : "Eatzy Driver collects your location even when the app is closed or not in use."}
      </Text>
      <View className="gap-1.5">
        {REASONS.map(({ icon: Icon, title, text }) => (
          <View key={title} className="flex-row gap-4 rounded-[28px] bg-white p-4">
            <View className="h-10 w-10 items-center justify-center rounded-2xl bg-lime-100">
              <Icon size={18} color="#4D7C0F" strokeWidth={2.5} />
            </View>
            <View className="flex-1">
              <Text className="text-[15px] font-bold text-[#1A1A1A]">{title}</Text>
              <Text className="mt-0.5 text-[13px] font-medium leading-[19px] text-gray-500">{text}</Text>
            </View>
          </View>
        ))}
      </View>
    </Sheet>
  );
}
