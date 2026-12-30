import React, { useEffect, useState } from "react";
import { BackHandler, ScrollView, View } from "react-native";
import Constants from "expo-constants";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  FadeUp,
  ProfileCard,
  ProfileHeading,
  ProfileMenuItem,
  SlidePage,
  useIdleReady,
  usePageSide,
  useSlidePages,
} from "@repo/app-ui";
import { Avatar, NAV_SPACE, useNavOnScroll, useNavStore } from "@repo/app-ui/kit";
import { useAuthStore } from "@repo/store";
import {
  Bell,
  Bike,
  FileText,
  HelpCircle,
  Landmark,
  LogOut,
  MotiView,
  Shield,
  TrendingUp,
  User,
  useSwipeConfirmation,
  type LucideIcon,
} from "@repo/ui";
import { useLogout } from "@/features/auth/session";
import { HEADER_HEIGHT, PageTop } from "@/features/navigation/DriverHeader";
import { BankPage } from "./BankPage";
import { DocumentsPage } from "./DocumentsPage";
import { EarningsPage } from "./EarningsPage";
import { HelpPage } from "./HelpPage";
import { NotificationsPage } from "./NotificationsPage";
import { PersonalPage } from "./PersonalPage";
import { SecurityPage } from "./SecurityPage";
import { VehiclePage } from "./VehiclePage";
import { useMyProfile } from "./useMyProfile";

const PAGES = {
  personal: PersonalPage,
  earnings: EarningsPage,
  vehicle: VehiclePage,
  bank: BankPage,
  documents: DocumentsPage,
  notifications: NotificationsPage,
  security: SecurityPage,
  help: HelpPage,
} as const;
type PageId = keyof typeof PAGES;
const PAGE_IDS = Object.keys(PAGES) as PageId[];

interface Entry {
  id: PageId;
  icon: LucideIcon;
  label: string;
  subLabel?: string;
}

export function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const side = usePageSide(720, 16);
  const onScroll = useNavOnScroll();
  const user = useAuthStore((s) => s.user);
  const { profile } = useMyProfile();
  const logout = useLogout();
  const { confirm } = useSwipeConfirmation();

  const [openPage, setOpenPage] = useState<PageId | null>(null);
  const isPrepared = useIdleReady(1200);
  const { open: slideTo, awayOf } = useSlidePages(PAGE_IDS);
  const show = (page: PageId | null) => {
    slideTo(page ? [page] : []);
    // The bar leaves together with the page that comes in. The header stays: the page slides over it
    requestAnimationFrame(() => {
      useNavStore.getState().setCovered(!!page);
      setOpenPage(page);
    });
  };
  useEffect(() => {
    if (!openPage) return;
    const back = BackHandler.addEventListener("hardwareBackPress", () => {
      show(null);
      return true;
    });
    return () => back.remove();
  });

  const pending = profile?.kycRevisionState?.pendingRevision;
  const account: Entry[] = [
    { id: "personal", icon: User, label: "Personal Info" },
    { id: "earnings", icon: TrendingUp, label: "Earnings", subLabel: "By week, by month" },
    { id: "vehicle", icon: Bike, label: "Vehicle" },
    { id: "bank", icon: Landmark, label: "Bank Account" },
    { id: "documents", icon: FileText, label: "Documents", subLabel: pending ? "Waiting for review" : undefined },
  ];
  const app: Entry[] = [
    { id: "notifications", icon: Bell, label: "Notifications" },
    { id: "security", icon: Shield, label: "Security & Privacy" },
    { id: "help", icon: HelpCircle, label: "Help Center" },
  ];
  const menu = (entries: Entry[]) => (
    <View className="gap-1">
      {entries.map(({ id, icon: Icon, label, subLabel }) => (
        <ProfileMenuItem
          key={id}
          icon={<Icon size={20} color="#4B5563" />}
          label={label}
          subLabel={subLabel}
          onPress={() => show(id)}
        />
      ))}
    </View>
  );

  return (
    <View className="flex-1 overflow-hidden bg-[#F7F7F7]">
      <ScrollView
        onScroll={onScroll}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingHorizontal: side,
          paddingTop: insets.top + HEADER_HEIGHT + 12,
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
            name={profile?.user.name ?? user?.name ?? "--"}
            note={profile?.vehicle_license_plate ?? user?.email ?? ""}
            picture={<Avatar name={user?.name} uri={profile?.profile_photo} size={72} radius={36} />}
          />
        </MotiView>
        <FadeUp delay={100}>
          <ProfileHeading>Account</ProfileHeading>
          {menu(account)}
        </FadeUp>
        <FadeUp delay={200}>
          <ProfileHeading>App</ProfileHeading>
          {menu(app)}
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
                description: "You will go offline and get no new orders.",
                confirmText: "Slide to log out",
                type: "danger",
                onConfirm: logout,
              })
            }
          />
        </FadeUp>
      </ScrollView>

      <PageTop tab="profile" />
      {PAGE_IDS.map((id) => {
        const Page = PAGES[id];
        return (
          <SlidePage key={id} away={awayOf(id)} isOpen={openPage === id} isPrepared={isPrepared}>
            <Page onBack={() => show(null)} />
          </SlidePage>
        );
      })}
    </View>
  );
}
