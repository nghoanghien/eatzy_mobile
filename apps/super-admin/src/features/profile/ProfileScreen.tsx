import React, { useEffect, useState } from "react";
import { BackHandler, ScrollView, Switch, Text, View } from "react-native";
import Constants from "expo-constants";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  FadeUp,
  ProfileCard,
  ProfileHeading,
  ProfileMenuItem,
  ProfileSubPage,
  ProfileValue,
  SlidePage,
  useIdleReady,
  useSlidePages,
} from "@repo/app-ui";
import { useAppSettingsStore, useAuthStore } from "@repo/store";
import { LogOut, Mail, MotiView, ShieldCheck, User, Vibrate, Volume2, useSwipeConfirmation } from "@repo/ui";
import { Avatar } from "@/components/Avatar";
import { NAV_SPACE } from "@/components/ListPage";
import { useLogout } from "@/features/auth/session";
import { useNavOnScroll } from "@/hooks/useNavOnScroll";
import { useUIStore } from "@/store/uiStore";

const ROLE = "Super Admin";
const INK = "#4B5563";
const SUB_PAGES = ["personal"] as const;

/** The same page as in the customer app, with what an administrator has of it. */
export function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const onScroll = useNavOnScroll();
  const user = useAuthStore((s) => s.user);
  const settings = useAppSettingsStore();
  const logout = useLogout();
  const { confirm } = useSwipeConfirmation();

  const [isPersonalOpen, setIsPersonalOpen] = useState(false);
  const isPrepared = useIdleReady(1200);
  const { open: slideTo, awayOf } = useSlidePages(SUB_PAGES);
  const showPersonal = (isOpen: boolean) => {
    slideTo(isOpen ? ["personal"] : []);
    // The bar leaves together with the page that comes in
    requestAnimationFrame(() => {
      useUIStore.getState().setNavVisible(!isOpen);
      setIsPersonalOpen(isOpen);
    });
  };
  useEffect(() => {
    if (!isPersonalOpen) return;
    const back = BackHandler.addEventListener("hardwareBackPress", () => {
      showPersonal(false);
      return true;
    });
    return () => back.remove();
  });

  const toggle = (label: string, isOn: boolean, onChange: (isOn: boolean) => void) => (
    <Switch
      value={isOn}
      onValueChange={onChange}
      accessibilityLabel={label}
      trackColor={{ true: "#A3E635", false: "#E5E7EB" }}
      thumbColor="#FFFFFF"
    />
  );

  return (
    <View className="flex-1 overflow-hidden bg-[#F7F7F7]">
      <ScrollView
        onScroll={onScroll}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingTop: insets.top + 20,
          paddingBottom: NAV_SPACE + insets.bottom,
          gap: 32,
        }}
      >
        <MotiView
          from={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ type: "timing", duration: 500 }}
        >
          <ProfileCard
            name={user?.name ?? "--"}
            note={user?.email ?? ""}
            picture={<Avatar name={user?.name} size={72} radius={36} />}
          />
        </MotiView>

        <FadeUp delay={100}>
          <ProfileHeading>Account</ProfileHeading>
          <View className="gap-1">
            <ProfileMenuItem
              icon={<User size={20} color={INK} />}
              label="Personal Info"
              onPress={() => showPersonal(true)}
            />
          </View>
        </FadeUp>

        <FadeUp delay={200}>
          <ProfileHeading>App</ProfileHeading>
          <View className="gap-1">
            <ProfileMenuItem
              icon={<Vibrate size={20} color={INK} />}
              label="Haptic feedback"
              aside={toggle("Haptic feedback", settings.hapticsEnabled, settings.setHapticsEnabled)}
            />
            <ProfileMenuItem
              icon={<Volume2 size={20} color={INK} />}
              label="Sounds"
              aside={toggle("Sounds", settings.soundEnabled, settings.setSoundEnabled)}
            />
          </View>
        </FadeUp>

        <FadeUp delay={300}>
          <ProfileMenuItem
            icon={<LogOut size={20} color="#EF4444" />}
            label="Log out"
            subLabel={`v${Constants.expoConfig?.version ?? ""}`}
            isDestructive
            onPress={() =>
              confirm({
                title: "Log out?",
                description: "Are you sure you want to log out?",
                confirmText: "Slide to log out",
                type: "danger",
                onConfirm: logout,
              })
            }
          />
        </FadeUp>
      </ScrollView>

      <SlidePage away={awayOf("personal")} isOpen={isPersonalOpen} isPrepared={isPrepared}>
        <ProfileSubPage title="Personal Info" backLabel="Back" onBack={() => showPersonal(false)}>
          <View className="mt-6 gap-5 px-1">
            {[
              { label: "Full name", icon: User, text: user?.name },
              { label: "Email", icon: Mail, text: user?.email },
              { label: "Role", icon: ShieldCheck, text: ROLE },
            ].map(({ label, icon, text }) => (
              <View key={label}>
                <Text className="mb-1 px-1 text-[10px] font-bold uppercase text-gray-400">{label}</Text>
                <ProfileValue icon={icon} text={text || "Not set yet"} />
              </View>
            ))}
          </View>
        </ProfileSubPage>
      </SlidePage>
    </View>
  );
}
