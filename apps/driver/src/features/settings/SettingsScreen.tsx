import React, { useState, type ReactNode } from "react";
import { ScrollView, StyleSheet, Switch, Text, View } from "react-native";
import Constants from "expo-constants";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { FadeUp, ShimmerBox, usePageSide } from "@repo/app-ui";
import { Button, NAV_SPACE, SliderField, thousands, useNavOnScroll } from "@repo/app-ui/kit";
import { useAppSettingsStore } from "@repo/store";
import { Banknote, Sun, Vibrate, Volume2, Zap, type LucideIcon } from "@repo/ui";
import { HEADER_HEIGHT, PageTop } from "@/features/navigation/DriverHeader";
import { useMyProfile } from "@/features/profile/useMyProfile";

const LIMIT = { least: 100_000, most: 5_000_000, step: 100_000, usual: 2_000_000 };

export function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const side = usePageSide(720, 16);
  const onScroll = useNavOnScroll();
  const settings = useAppSettingsStore();

  return (
    <View className="flex-1 overflow-hidden bg-[#F7F7F7]">
      <ScrollView
        className="flex-1"
        onScroll={onScroll}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingHorizontal: side,
          paddingTop: insets.top + HEADER_HEIGHT + 12,
          paddingBottom: NAV_SPACE + insets.bottom,
          gap: 16,
        }}
      >
        <FadeUp delay={0}>
          <AutoAccept />
        </FadeUp>
        <FadeUp delay={80}>
          <CashLimit />
        </FadeUp>
        <FadeUp delay={160}>
          <View className="gap-3">
            <Row
              icon={Sun}
              title="Keep the screen on"
              text="While you are online"
              value={settings.keepAwakeWhenOnline}
              onChange={settings.setKeepAwakeWhenOnline}
            />
            <Row
              icon={Volume2}
              title="Sounds"
              text="New orders, messages and buttons"
              value={settings.soundEnabled}
              onChange={settings.setSoundEnabled}
            />
            <Row
              icon={Vibrate}
              title="Haptic feedback"
              text="A short buzz when you touch something"
              value={settings.hapticsEnabled}
              onChange={settings.setHapticsEnabled}
            />
          </View>
        </FadeUp>
        <Text className="py-4 text-center text-xs font-semibold text-gray-300">
          Eatzy Driver v{Constants.expoConfig?.version}
        </Text>
      </ScrollView>
      <PageTop tab="settings" />
    </View>
  );
}

const Box = ({ children }: { children: ReactNode }) => (
  <View className="rounded-[36px] border border-gray-100 bg-white p-5" style={styles.box}>
    {children}
  </View>
);

interface TitleProps {
  icon: LucideIcon;
  title: string;
  text: string;
  aside?: ReactNode;
}

const Title = ({ icon: Icon, title, text, aside }: TitleProps) => (
  <View className="flex-row items-center gap-4">
    <View className="h-12 w-12 items-center justify-center rounded-2xl bg-lime-100">
      <Icon size={22} color="#4D7C0F" strokeWidth={2.4} />
    </View>
    <View className="flex-1">
      <Text className="text-base font-bold tracking-tight text-[#1A1A1A]">{title}</Text>
      <Text className="mt-0.5 text-xs font-medium leading-[17px] text-gray-400">{text}</Text>
    </View>
    {aside}
  </View>
);

interface RowProps extends Omit<TitleProps, "aside"> {
  value: boolean;
  onChange: (isOn: boolean) => void;
}

const Row = ({ value, onChange, ...title }: RowProps) => (
  <Box>
    <Title
      {...title}
      aside={
        <Switch
          value={value}
          onValueChange={onChange}
          accessibilityLabel={title.title}
          trackColor={{ true: "#A3E635", false: "#E5E7EB" }}
          thumbColor="#FFFFFF"
        />
      }
    />
  </Box>
);

/** What the server does with an offer that ran out. */
function AutoAccept() {
  const { profile, save } = useMyProfile();
  // The switch moves at once; `null` again as soon as the server has answered
  const [wanted, setWanted] = useState<boolean | null>(null);
  const isAuto = wanted ?? profile?.autoAccept ?? true;
  const change = (isOn: boolean) => {
    if (!profile || wanted !== null) return;
    setWanted(isOn);
    void save({ autoAccept: isOn }, isOn ? "Auto-accept is on" : "Auto-accept is off").then(() => setWanted(null));
  };
  return (
    <Row
      icon={Zap}
      title="Auto-accept orders"
      text={
        isAuto
          ? "An offer without an answer in 30 seconds is accepted for you"
          : "An offer without an answer in 30 seconds goes to another driver, and you go offline"
      }
      value={isAuto}
      onChange={change}
    />
  );
}

/** Orders paid in cash above this amount go to other drivers. */
function CashLimit() {
  const { profile, isPending, isSaving, save } = useMyProfile();
  const saved = profile?.codLimit ?? LIMIT.usual;
  // `null` until it is moved: what the server says counts
  const [chosen, setChosen] = useState<number | null>(null);
  const limit = chosen ?? saved;

  return (
    <Box>
      <Title icon={Banknote} title="Cash limit (COD)" text="The highest order value that you can take" />
      {isPending ? (
        <ShimmerBox tone="gray100" className="mt-6 h-32 rounded-3xl" />
      ) : (
        <>
          <Text className="mb-2 mt-6 text-center font-anton text-4xl leading-[52px] text-primary">
            {thousands(limit)}
            <Text className="text-lg text-gray-300"> đ</Text>
          </Text>
          <SliderField
            label="Limit"
            value={limit}
            onChange={setChosen}
            min={LIMIT.least}
            max={Math.max(LIMIT.most, saved)}
            step={LIMIT.step}
            format={(value) => `${thousands(value)}đ`}
          />
          <View className="mt-5">
            <Button
              isWide={false}
              label="Update limit"
              isLoading={isSaving}
              disabled={limit === saved || !profile}
              onPress={() =>
                void save({ codLimit: limit }, "Cash limit updated").then((isDone) => isDone && setChosen(null))
              }
            />
          </View>
        </>
      )}
    </Box>
  );
}

const styles = StyleSheet.create({ box: { boxShadow: "0 4px 20px rgba(0,0,0,0.03)" } });
