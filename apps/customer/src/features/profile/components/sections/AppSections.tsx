import React, { useState, type ReactNode } from "react";
import { Linking, Switch, Text, View } from "react-native";
import { useMMKVBoolean } from "react-native-mmkv";
import { authApi } from "@repo/api";
import { ChangePassword, ProfileHeading, ProfileMenuItem, ProfileSubPage, type SubPageShell } from "@repo/app-ui";
import { useAppSettingsStore } from "@repo/store";
import {
  Info,
  Lock,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  ShieldCheck,
  Vibrate,
  Volume2,
  type LucideIcon,
} from "@repo/ui";
import { MESSAGES_KEY } from "@/features/socket/messagesKey";

const SUPPORT_PHONE = "1900 1234";
const SUPPORT_EMAIL = "support@eatzy.com";

const open = (url: string) => void Linking.openURL(url).catch(() => {});
const callSupport = () => open(`tel:${SUPPORT_PHONE.replace(/\s/g, "")}`);

interface SectionProps {
  shell: SubPageShell;
}

interface RowProps {
  icon: LucideIcon;
  label: string;
  note: string;
}

const Row = ({ icon: Icon, label, note, onPress }: RowProps & { onPress: () => void }) => (
  <ProfileMenuItem icon={<Icon size={20} color="#4B5563" />} label={label} subLabel={note} onPress={onPress} />
);

function SwitchRow({
  icon: Icon,
  label,
  note,
  value,
  onChange,
}: RowProps & { value: boolean; onChange: (isOn: boolean) => void }) {
  return (
    <ProfileMenuItem
      icon={<Icon size={20} color="#4B5563" />}
      label={label}
      subLabel={note}
      onPress={() => onChange(!value)}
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
}

const Group = ({ title, children }: { title: string; children: ReactNode }) => (
  <View>
    <ProfileHeading>{title}</ProfileHeading>
    <View className="gap-1">{children}</View>
  </View>
);

const Note = ({ icon: Icon, children }: { icon: LucideIcon; children: string }) => (
  <View className="flex-row gap-3 rounded-[28px] bg-gray-100 p-4">
    <Icon size={18} color="#9CA3AF" />
    <Text className="flex-1 text-[13px] font-medium leading-[19px] text-gray-500">{children}</Text>
  </View>
);

/** Profile → Notification Settings. Only what the app does. */
export function NotificationSection({ shell }: SectionProps) {
  const { soundEnabled, setSoundEnabled, hapticsEnabled, setHapticsEnabled } = useAppSettingsStore();
  const [hasMessages = true, setHasMessages] = useMMKVBoolean(MESSAGES_KEY);
  return (
    <ProfileSubPage {...shell}>
      <View className="mt-4 gap-6">
        <Group title="Channels">
          <SwitchRow
            icon={Volume2}
            label="Sound"
            note="New messages, orders and buttons"
            value={soundEnabled}
            onChange={setSoundEnabled}
          />
          <SwitchRow
            icon={Vibrate}
            label="Vibration"
            note="A short buzz when you touch something"
            value={hapticsEnabled}
            onChange={setHapticsEnabled}
          />
        </Group>
        <Group title="Content">
          <SwitchRow
            icon={MessageCircle}
            label="Driver messages"
            note="Shown when your driver writes to you"
            value={hasMessages}
            onChange={setHasMessages}
          />
        </Group>
        <Note icon={Info}>These settings only apply to this phone.</Note>
      </View>
    </ProfileSubPage>
  );
}

/** Profile → Security & Privacy. */
export function SecuritySection({ shell }: SectionProps) {
  const [isChanging, setIsChanging] = useState(false);
  return (
    <ProfileSubPage {...shell}>
      <View className="mt-4 gap-6">
        <View className="gap-1">
          <Row
            icon={MapPin}
            label="Location access"
            note="Choose when the app may use it"
            onPress={() => void Linking.openSettings()}
          />
          <Row
            icon={Lock}
            label="Change password"
            note="With your current password"
            onPress={() => setIsChanging((isOpen) => !isOpen)}
          />
          {isChanging ? (
            <ChangePassword change={authApi.changePassword} onDone={() => setIsChanging(false)} language="vi" />
          ) : null}
        </View>
        <Note icon={ShieldCheck}>
          Restaurants and drivers only see your name, your phone number and the address of the order they bring you.
        </Note>
      </View>
    </ProfileSubPage>
  );
}

const QUESTIONS = [
  {
    ask: "Can I cancel my order?",
    answer: "Yes, as long as the restaurant has not confirmed it: open the order and choose to cancel it.",
  },
  {
    ask: "How do I reach my driver?",
    answer: "Open the order and tap the message button on the card of your driver.",
  },
  {
    ask: "Where do I see what I have paid?",
    answer: "Under Wallet & Payment, or in the details of an order in your history.",
  },
];

/** Profile → Help Center. */
export function HelpSection({ shell }: SectionProps) {
  return (
    <ProfileSubPage {...shell}>
      <View className="mt-4 gap-6">
        <Group title="Contact">
          <Row icon={Phone} label="Hotline" note={SUPPORT_PHONE} onPress={callSupport} />
          <Row icon={Mail} label="Email" note={SUPPORT_EMAIL} onPress={() => open(`mailto:${SUPPORT_EMAIL}`)} />
        </Group>
        <View>
          <ProfileHeading>Questions</ProfileHeading>
          <View className="gap-1">
            {QUESTIONS.map(({ ask, answer }) => (
              <View key={ask} className="gap-1 rounded-3xl border border-gray-100 bg-white p-4">
                <Text className="text-sm font-bold text-[#1A1A1A]">{ask}</Text>
                <Text className="text-[13px] font-medium leading-[19px] text-gray-500">{answer}</Text>
              </View>
            ))}
          </View>
        </View>
      </View>
    </ProfileSubPage>
  );
}
