import React, { useState } from "react";
import { Linking, ScrollView, Switch, Text, View } from "react-native";
import Constants from "expo-constants";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  ChangePassword,
  FadeUp,
  ProfileCard,
  ProfileHeading,
  ProfileMenuItem,
  ProfileSubPage,
  ProfileValue,
  SlidePage,
  useBackHandler,
  useIdleReady,
  usePageSide,
  useSlidePages,
} from "@repo/app-ui";
import { Avatar, NAV_SPACE, useNavOnScroll, useNavStore } from "@repo/app-ui/kit";
import { useAppSettingsStore } from "@repo/store";
import {
  HelpCircle,
  Lock,
  LogOut,
  Mail,
  MotiView,
  Phone,
  ShieldCheck,
  Store,
  Sun,
  User,
  Users,
  Vibrate,
  Volume2,
  useSwipeConfirmation,
} from "@repo/ui";
import { ROLES } from "@/features/auth/access";
import { useRestaurantIdentity } from "@/features/auth/hooks/useRestaurantIdentity";
import { useRestaurantSession } from "@/features/auth/hooks/useRestaurantSession";
import { useStoreAccess } from "@/features/auth/hooks/useStoreAccess";
import { useLogout } from "@/features/auth/session";
import { StaffPage } from "@/features/staff/StaffPage";
import { restaurantApi } from "@/services/restaurant-api";

const INK = "#4B5563";
const SUPPORT = { email: "merchant-support@eatzy.com", hotline: "1900 8888" };
const SUB_PAGES = ["personal", "password", "staff", "help"] as const;
type SubPage = (typeof SUB_PAGES)[number];

/** The same page as in the other apps, with what a store has of it. */
export function ProfilePage() {
  const insets = useSafeAreaInsets();
  const side = usePageSide(720, 16);
  const onScroll = useNavOnScroll();
  const { user } = useRestaurantSession();
  const { restaurant } = useRestaurantIdentity();
  const { role, may } = useStoreAccess();
  const hasStaff = may("MANAGE_STAFF");
  const settings = useAppSettingsStore();
  const logout = useLogout();
  const { confirm } = useSwipeConfirmation();

  const [openSub, setOpenSub] = useState<SubPage | null>(null);
  const isPrepared = useIdleReady(1200);
  const { open: slideTo, awayOf } = useSlidePages(SUB_PAGES);
  const show = (page: SubPage | null) => {
    slideTo(page ? [page] : []);
    // The bar leaves together with the page that comes in
    requestAnimationFrame(() => {
      useNavStore.getState().setNavVisible(!page);
      setOpenSub(page);
    });
  };
  // Heard only once: a sheet over the page comes later, and is closed first
  useBackHandler(!!openSub, () => show(null));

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
    <View className="flex-1 overflow-hidden bg-[#F7F7F7]" style={{ paddingTop: insets.top }}>
      <ScrollView
        onScroll={onScroll}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingHorizontal: side,
          paddingTop: 20,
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
            picture={<Avatar name={user?.name} uri={restaurant?.avatarUrl} size={72} radius={36} />}
          />
        </MotiView>

        <FadeUp delay={100}>
          <ProfileHeading>Account</ProfileHeading>
          <View className="gap-1">
            <ProfileMenuItem
              icon={<User size={20} color={INK} />}
              label="Personal Info"
              onPress={() => show("personal")}
            />
            <ProfileMenuItem
              icon={<Lock size={20} color={INK} />}
              label="Change password"
              onPress={() => show("password")}
            />
            {hasStaff ? (
              <ProfileMenuItem
                icon={<Users size={20} color={INK} />}
                label="Staff"
                subLabel="Accounts and roles of your store"
                onPress={() => show("staff")}
              />
            ) : null}
          </View>
        </FadeUp>

        <FadeUp delay={200}>
          <ProfileHeading>App</ProfileHeading>
          <View className="gap-1">
            <ProfileMenuItem
              icon={<Volume2 size={20} color={INK} />}
              label="Sounds"
              aside={toggle("Sounds", settings.soundEnabled, settings.setSoundEnabled)}
            />
            <ProfileMenuItem
              icon={<Vibrate size={20} color={INK} />}
              label="Haptic feedback"
              aside={toggle("Haptic feedback", settings.hapticsEnabled, settings.setHapticsEnabled)}
            />
            <ProfileMenuItem
              icon={<Sun size={20} color={INK} />}
              label="Keep the screen on"
              subLabel="While the store is open"
              aside={toggle("Keep the screen on", settings.keepAwakeWhenOnline, settings.setKeepAwakeWhenOnline)}
            />
            <ProfileMenuItem
              icon={<HelpCircle size={20} color={INK} />}
              label="Help Center"
              onPress={() => show("help")}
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
                description: "New orders will not reach this phone.",
                confirmText: "Slide to log out",
                type: "danger",
                onConfirm: logout,
              })
            }
          />
        </FadeUp>
      </ScrollView>

      <SlidePage away={awayOf("personal")} isOpen={openSub === "personal"} isPrepared={isPrepared}>
        <ProfileSubPage title="Personal Info" backLabel="Back" onBack={() => show(null)}>
          <View className="mt-6 gap-5 px-1">
            {[
              { label: "Full name", icon: User, text: user?.name },
              { label: "Email", icon: Mail, text: user?.email },
              { label: "Phone number", icon: Phone, text: user?.phone },
              { label: "Store", icon: Store, text: restaurant?.name },
              { label: "Role", icon: ShieldCheck, text: role && ROLES[role].label },
            ].map(({ label, icon, text }) => (
              <View key={label}>
                <Text className="mb-1 px-1 text-[10px] font-bold uppercase text-gray-400">{label}</Text>
                <ProfileValue icon={icon} text={text || "Not set yet"} />
              </View>
            ))}
          </View>
        </ProfileSubPage>
      </SlidePage>

      <SlidePage away={awayOf("password")} isOpen={openSub === "password"} isPrepared={isPrepared}>
        <ProfileSubPage title="Change Password" backLabel="Back" onBack={() => show(null)}>
          <ChangePassword change={restaurantApi.auth.changePassword} onDone={() => show(null)} />
        </ProfileSubPage>
      </SlidePage>

      {hasStaff ? (
        <SlidePage away={awayOf("staff")} isOpen={openSub === "staff"} isPrepared={isPrepared}>
          <StaffPage isOpen={openSub === "staff"} onBack={() => show(null)} />
        </SlidePage>
      ) : null}

      <SlidePage away={awayOf("help")} isOpen={openSub === "help"} isPrepared={isPrepared}>
        <ProfileSubPage title="Help Center" backLabel="Back" onBack={() => show(null)}>
          <View className="mt-6 gap-1">
            <ProfileMenuItem
              icon={<Mail size={20} color={INK} />}
              label="Email"
              subLabel={SUPPORT.email}
              onPress={() => void Linking.openURL(`mailto:${SUPPORT.email}`).catch(() => {})}
            />
            <ProfileMenuItem
              icon={<Phone size={20} color={INK} />}
              label="Hotline"
              subLabel={SUPPORT.hotline}
              onPress={() => void Linking.openURL(`tel:${SUPPORT.hotline.replace(/\s/g, "")}`).catch(() => {})}
            />
          </View>
        </ProfileSubPage>
      </SlidePage>
    </View>
  );
}
