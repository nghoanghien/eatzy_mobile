import React, { useCallback, useEffect, useState } from "react";
import { ScrollView, View } from "react-native";
import { useFocusEffect } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  Bell,
  CreditCard,
  HelpCircle,
  LogOut,
  MapPin,
  MotiView,
  PieChart,
  ShieldCheck,
  User,
  useLoading,
} from "@repo/ui";
import {
  FadeUp,
  ProfileCard,
  ProfileHeading,
  ProfileMenuItem,
  PullToRefresh,
  SlidePage,
  useIsTablet,
  usePageSide,
  useSlidePages,
  builtWhenOpened,
  useIdleReady,
} from "@repo/app-ui";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { useConfirmLogout } from "@/features/auth/hooks/useConfirmLogout";
import { WidePage, WideProfile, type ProfileSection } from "@/features/profile/components/WideProfile";
import { HelpSection, NotificationSection, SecuritySection } from "@/features/profile/components/sections/AppSections";
import PaymentMethodsSection from "@/features/profile/components/sections/PaymentMethodsSection";
import PersonalInfoSection from "@/features/profile/components/sections/PersonalInfoSection";
import SavedAddressesSection from "@/features/profile/components/sections/SavedAddressesSection";
import { SpendingSection } from "@/features/profile/components/sections/SpendingSection";
import WalletManageView from "@/features/profile/components/sections/WalletManageView";
import { mockCustomerProfile } from "@/features/profile/data/mockProfileData";
import { useCustomerAddresses } from "@/features/profile/hooks/useCustomerAddresses";
import { useCustomerProfile } from "@/features/profile/hooks/useCustomerProfile";
import { useProfilePhoto } from "@/features/profile/hooks/useProfilePhoto";
import { useCustomerWalletTransactions } from "@/features/profile/hooks/useCustomerWalletTransactions";
import { useMobileBackHandler } from "@/hooks/useMobileBackHandler";
import { useUIStore } from "@/store/uiStore";

type WalletView = "main" | "topup" | "withdraw";

const SUB_PAGES = [
  "personal",
  "addresses",
  "payment",
  "spending",
  "topup",
  "withdraw",
  "notifications",
  "security",
  "help",
] as const;

const SECTION_META: Record<ProfileSection, { title: string; subtitle: string }> = {
  personal: { title: "PERSONAL INFO", subtitle: "Manage your biography and profile" },
  addresses: { title: "SAVED ADDRESSES", subtitle: "Your delivery locations" },
  payment: { title: "WALLET & PAYMENT", subtitle: "Manage your balance and transactions" },
  spending: { title: "SPENDING", subtitle: "What you paid for your orders" },
  notifications: { title: "NOTIFICATIONS", subtitle: "How Eatzy gets your attention" },
  security: { title: "SECURITY & PRIVACY", subtitle: "Your account and your data" },
  help: { title: "HELP CENTER", subtitle: "We are here for you" },
};

/** About the app itself: they have nothing to load. */
const APP_PAGES = [
  { id: "notifications", Section: NotificationSection },
  { id: "security", Section: SecuritySection },
  { id: "help", Section: HelpSection },
] as const;

function ProfilePage() {
  const insets = useSafeAreaInsets();
  const side = usePageSide(720, 16);
  const isTablet = useIsTablet();
  const { hide } = useLoading();
  const { user, refreshUser } = useAuth();
  const { profile, refresh: refreshProfile } = useCustomerProfile();
  const { changePhoto, isSending } = useProfilePhoto();
  const { refresh: refreshAddresses } = useCustomerAddresses();
  const { refresh: refreshWallet } = useCustomerWalletTransactions();
  const handleLogout = useConfirmLogout();
  const setBottomNavVisible = useUIStore((s) => s.setBottomNavVisible);
  const setHeaderVisible = useUIStore((s) => s.setHeaderVisible);

  const [section, setSection] = useState<ProfileSection | null>(null);
  // A tablet always shows one of them, next to the menu
  const shown = section ?? (isTablet ? "personal" : null);
  const [walletView, setWalletView] = useState<WalletView>("main");

  // Built while the menu is on screen, so that a tap only has to slide them in
  const isPrepared = useIdleReady(1200);
  const { open: slideTo, awayOf } = useSlidePages(SUB_PAGES);
  // The header and the bottom bar leave together with the page that comes in, so all of it starts here
  const setChromeVisible = useCallback(
    (isVisible: boolean) => {
      setBottomNavVisible(isVisible);
      setHeaderVisible(isVisible);
    },
    [setBottomNavVisible, setHeaderVisible],
  );
  const openSection = (next: ProfileSection | null) => {
    slideTo(next ? [next] : []);
    requestAnimationFrame(() => {
      setChromeVisible(next === null);
      setSection(next);
    });
  };
  const openWallet = (next: WalletView) => {
    slideTo(next === "main" ? ["payment"] : ["payment", next]);
    requestAnimationFrame(() => setWalletView(next));
  };

  const isSubPageOpen = (section !== null && !isTablet) || walletView !== "main";

  useMobileBackHandler(isSubPageOpen, () => {
    if (isTablet) setWalletView("main");
    else if (walletView !== "main") openWallet("main");
    else openSection(null);
  });

  useFocusEffect(
    useCallback(() => {
      const timer = setTimeout(hide, 500);
      return () => clearTimeout(timer);
    }, [hide]),
  );

  useEffect(() => () => setChromeVisible(true), [setChromeVisible]);

  // Merge real account data over the placeholder profile
  const displayProfile = {
    ...mockCustomerProfile,
    name: user?.name || profile?.user?.name || mockCustomerProfile.name,
    email: user?.email || profile?.user?.email || mockCustomerProfile.email,
    phone: user?.phone || profile?.user?.phoneNumber || mockCustomerProfile.phone,
    profilePhoto: profile?.user?.avatar || "",
    dateOfBirth: profile?.date_of_birth,
    hometown: profile?.hometown,
    address: profile?.user?.address,
    gender: profile?.user?.gender,
    age: profile?.user?.age,
  };

  const handleRefresh = useCallback(async () => {
    if (shown === "personal") await refreshProfile();
    else if (shown === "addresses") await refreshAddresses();
    else if (shown === "payment") await refreshWallet();
    else await refreshUser();
  }, [shown, refreshProfile, refreshAddresses, refreshWallet, refreshUser]);

  const refreshControl = <PullToRefresh onRefresh={handleRefresh} />;

  const shellOf = (id: ProfileSection) => ({
    ...SECTION_META[id],
    onBack: () => openSection(null),
    refreshControl: APP_PAGES.some((page) => page.id === id) ? undefined : refreshControl,
    isPanel: isTablet,
  });
  const card = (
    <ProfileCard
      name={displayProfile.name}
      note={displayProfile.email || "No email yet"}
      photo={displayProfile.profilePhoto}
      gender={displayProfile.gender}
      onChangePhoto={changePhoto}
      isSending={isSending}
    />
  );

  if (isTablet)
    return (
      <WideProfile
        card={card}
        section={shown ?? "personal"}
        onSection={(next) => {
          setSection(next);
          setWalletView("main");
        }}
        onLogout={handleLogout}
      >
        <WidePage isOpen={shown === "personal"} isPrepared={isPrepared}>
          <PersonalInfoSection profile={displayProfile} shell={shellOf("personal")} />
        </WidePage>
        <WidePage isOpen={shown === "addresses"} isPrepared={isPrepared}>
          <SavedAddressesSection shell={shellOf("addresses")} />
        </WidePage>
        <WidePage isOpen={shown === "payment" && walletView === "main"} isPrepared={isPrepared}>
          <PaymentMethodsSection
            shell={shellOf("payment")}
            onOpenManage={(type) => setWalletView(type === "TOPUP" ? "topup" : "withdraw")}
          />
        </WidePage>
        <WidePage isOpen={shown === "payment" && walletView !== "main"} isPrepared={false}>
          <WalletManageView
            onBack={() => setWalletView("main")}
            defaultType={walletView === "withdraw" ? "WITHDRAW" : "TOPUP"}
            isPanel
          />
        </WidePage>
        <WidePage isOpen={shown === "spending"} isPrepared={false}>
          <SpendingSection shell={shellOf("spending")} />
        </WidePage>
        {APP_PAGES.map(({ id, Section }) => (
          <WidePage key={id} isOpen={shown === id} isPrepared={isPrepared}>
            <Section shell={shellOf(id)} />
          </WidePage>
        ))}
      </WideProfile>
    );

  return (
    <View className="flex-1 bg-[#F7F7F7] overflow-hidden">
      {/* Main menu */}
      <ScrollView
        className="flex-1"
        showsVerticalScrollIndicator={false}
        refreshControl={refreshControl}
        contentContainerStyle={{ paddingHorizontal: side, paddingTop: insets.top + 72, paddingBottom: 160, gap: 32 }}
      >
        <MotiView
          from={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ type: "timing", duration: 500 }}
        >
          {card}
        </MotiView>

        <FadeUp delay={100}>
          <ProfileHeading>Account</ProfileHeading>
          <View className="gap-1">
            <ProfileMenuItem
              icon={<User size={20} color="#4B5563" />}
              label="Personal Info"
              subLabel="Edit Profile"
              onPress={() => openSection("personal")}
            />
            <ProfileMenuItem
              icon={<MapPin size={20} color="#4B5563" />}
              label="Saved Addresses"
              subLabel="Home, Office"
              onPress={() => openSection("addresses")}
            />
            <ProfileMenuItem
              icon={<CreditCard size={20} color="#4B5563" />}
              label="Wallet & Payment"
              subLabel="Top-up, History"
              onPress={() => openSection("payment")}
            />
            <ProfileMenuItem
              icon={<PieChart size={20} color="#4B5563" />}
              label="Spending"
              subLabel="By week, By month"
              onPress={() => openSection("spending")}
            />
          </View>
        </FadeUp>

        <FadeUp delay={200}>
          <ProfileHeading>App</ProfileHeading>
          <View className="gap-1">
            <ProfileMenuItem
              icon={<Bell size={20} color="#4B5563" />}
              label="Notification Settings"
              subLabel="Sound, Vibration"
              onPress={() => openSection("notifications")}
            />
            <ProfileMenuItem
              icon={<ShieldCheck size={20} color="#4B5563" />}
              label="Security & Privacy"
              subLabel="Location, Password"
              onPress={() => openSection("security")}
            />
            <ProfileMenuItem
              icon={<HelpCircle size={20} color="#4B5563" />}
              label="Help Center"
              subLabel="Hotline, Questions"
              onPress={() => openSection("help")}
            />
          </View>
        </FadeUp>

        <FadeUp delay={300}>
          <ProfileMenuItem
            icon={<LogOut size={20} color="#EF4444" />}
            label="Log Out"
            subLabel="v2.4.8"
            isDestructive
            onPress={handleLogout}
          />
        </FadeUp>
      </ScrollView>

      {/* Sub page */}
      <SlidePage away={awayOf("personal")} isOpen={section === "personal"} isPrepared={isPrepared}>
        <PersonalInfoSection profile={displayProfile} shell={shellOf("personal")} />
      </SlidePage>
      <SlidePage away={awayOf("addresses")} isOpen={section === "addresses"} isPrepared={isPrepared}>
        <SavedAddressesSection shell={shellOf("addresses")} />
      </SlidePage>
      <SlidePage away={awayOf("payment")} isOpen={section === "payment"} isPrepared={isPrepared}>
        <PaymentMethodsSection
          shell={shellOf("payment")}
          onOpenManage={(type) => openWallet(type === "TOPUP" ? "topup" : "withdraw")}
        />
      </SlidePage>
      <SlidePage away={awayOf("spending")} isOpen={section === "spending"} isPrepared={isPrepared}>
        <SpendingSection shell={shellOf("spending")} />
      </SlidePage>
      {APP_PAGES.map(({ id, Section }) => (
        <SlidePage key={id} away={awayOf(id)} isOpen={section === id} isPrepared={isPrepared}>
          <Section shell={shellOf(id)} />
        </SlidePage>
      ))}
      {(["topup", "withdraw"] as const).map((view) => (
        <SlidePage
          key={view}
          away={awayOf(view)}
          isOpen={walletView === view}
          isPrepared={isPrepared && section === "payment"}
        >
          <WalletManageView onBack={() => openWallet("main")} defaultType={view === "topup" ? "TOPUP" : "WITHDRAW"} />
        </SlidePage>
      ))}
    </View>
  );
}

export default React.memo(builtWhenOpened(ProfilePage));
