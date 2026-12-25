import React, { useCallback, useEffect, useState } from "react";
import { ScrollView, Text, View } from "react-native";
import { useFocusEffect } from "expo-router";
import { useSharedValue } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  Bell,
  CreditCard,
  HelpCircle,
  LogOut,
  MapPin,
  MotiView,
  ShieldCheck,
  User,
  useLoading,
  useSwipeConfirmation,
} from "@repo/ui";
import { PullToRefresh } from "@/components/ui/PullToRefresh";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { useLogout } from "@/features/auth/hooks/useLogout";
import { CustomerProfileCard, FadeUp, ProfileMenuItem } from "@/features/profile/components/ProfileBits";
import { SlidePage } from "@/features/profile/components/SlidePage";
import PaymentMethodsSection from "@/features/profile/components/sections/PaymentMethodsSection";
import PersonalInfoSection from "@/features/profile/components/sections/PersonalInfoSection";
import SavedAddressesSection from "@/features/profile/components/sections/SavedAddressesSection";
import WalletManageView from "@/features/profile/components/sections/WalletManageView";
import { mockCustomerProfile } from "@/features/profile/data/mockProfileData";
import { useCustomerAddresses } from "@/features/profile/hooks/useCustomerAddresses";
import { useCustomerProfile } from "@/features/profile/hooks/useCustomerProfile";
import { useCustomerWalletTransactions } from "@/features/profile/hooks/useCustomerWalletTransactions";
import { useIdleReady } from "@/hooks/useIdleReady";
import { useMobileBackHandler } from "@/hooks/useMobileBackHandler";
import { useUIStore } from "@/store/uiStore";

type MobileSection = "personal" | "addresses" | "payment";
type WalletView = "main" | "topup" | "withdraw";

const SECTION_META: Record<MobileSection, { title: string; subtitle: string }> = {
  personal: { title: "PERSONAL INFO", subtitle: "Manage your biography and profile" },
  addresses: { title: "SAVED ADDRESSES", subtitle: "Your delivery locations" },
  payment: { title: "WALLET & PAYMENT", subtitle: "Manage your balance and transactions" },
};

function ProfilePage() {
  const insets = useSafeAreaInsets();
  const { confirm } = useSwipeConfirmation();
  const { show, hide } = useLoading();
  const { user, refreshUser } = useAuth();
  const { profile, refresh: refreshProfile } = useCustomerProfile();
  const { refresh: refreshAddresses } = useCustomerAddresses();
  const { refresh: refreshWallet } = useCustomerWalletTransactions();
  const { handleLogout: performLogout } = useLogout();
  const setBottomNavVisible = useUIStore((s) => s.setBottomNavVisible);
  const setHeaderVisible = useUIStore((s) => s.setHeaderVisible);

  const [section, setSection] = useState<MobileSection | null>(null);
  const [walletView, setWalletView] = useState<WalletView>("main");

  // Built while the menu is on screen, so that a tap only has to slide them in
  const isPrepared = useIdleReady(1200);
  const openPages = useSharedValue<string[]>([]);
  const openSection = (next: MobileSection | null) => {
    openPages.value = next ? [next] : [];
    requestAnimationFrame(() => setSection(next));
  };
  const openWallet = (next: WalletView) => {
    openPages.value = next === "main" ? ["payment"] : ["payment", next];
    requestAnimationFrame(() => setWalletView(next));
  };

  const isSubPageOpen = section !== null || walletView !== "main";

  useMobileBackHandler(isSubPageOpen, () => {
    if (walletView !== "main") openWallet("main");
    else openSection(null);
  });

  useFocusEffect(
    useCallback(() => {
      const timer = setTimeout(hide, 500);
      return () => clearTimeout(timer);
    }, [hide]),
  );

  // Sub pages are full screen: hide the global header and the floating nav
  useEffect(() => {
    setBottomNavVisible(!isSubPageOpen);
    setHeaderVisible(!isSubPageOpen);
    return () => {
      setBottomNavVisible(true);
      setHeaderVisible(true);
    };
  }, [isSubPageOpen, setBottomNavVisible, setHeaderVisible]);

  const handleLogout = () => {
    confirm({
      title: "Log Out",
      description: "Are you sure you want to log out of the application?",
      confirmText: "Swipe to log out",
      type: "danger",
      onConfirm: async () => {
        show();
        performLogout();
      },
    });
  };

  // Merge real account data over the placeholder profile
  const displayProfile = {
    ...mockCustomerProfile,
    name: user?.name || profile?.user?.name || mockCustomerProfile.name,
    email: user?.email || profile?.user?.email || mockCustomerProfile.email,
    phone: user?.phone || profile?.user?.phoneNumber || mockCustomerProfile.phone,
    profilePhoto: profile?.user?.avatar || mockCustomerProfile.profilePhoto,
    dateOfBirth: profile?.date_of_birth,
    hometown: profile?.hometown,
    address: profile?.user?.address,
    gender: profile?.user?.gender,
    age: profile?.user?.age,
  };

  const handleRefresh = useCallback(async () => {
    if (section === "personal") await refreshProfile();
    else if (section === "addresses") await refreshAddresses();
    else if (section === "payment") await refreshWallet();
    else await refreshUser();
  }, [section, refreshProfile, refreshAddresses, refreshWallet, refreshUser]);

  const refreshControl = <PullToRefresh onRefresh={handleRefresh} />;

  const shellOf = (id: MobileSection) => ({ ...SECTION_META[id], onBack: () => openSection(null), refreshControl });

  return (
    <View className="flex-1 bg-[#F7F7F7] overflow-hidden">
      {/* Main menu */}
      <ScrollView
        className="flex-1"
        showsVerticalScrollIndicator={false}
        refreshControl={refreshControl}
        contentContainerStyle={{ paddingHorizontal: 16, paddingTop: insets.top + 72, paddingBottom: 160, gap: 32 }}
      >
        <MotiView
          from={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ type: "timing", duration: 500 }}
        >
          <CustomerProfileCard profile={displayProfile} />
        </MotiView>

        <FadeUp delay={100}>
          <Text className="text-sm font-bold text-gray-400 uppercase tracking-widest mb-4 pl-2">Account</Text>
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
          </View>
        </FadeUp>

        <FadeUp delay={200}>
          <Text className="text-sm font-bold text-gray-400 uppercase tracking-widest mb-4 pl-2">App</Text>
          <View className="gap-1">
            <ProfileMenuItem icon={<Bell size={20} color="#4B5563" />} label="Notification Settings" />
            <ProfileMenuItem icon={<ShieldCheck size={20} color="#4B5563" />} label="Security & Privacy" />
            <ProfileMenuItem icon={<HelpCircle size={20} color="#4B5563" />} label="Help Center" />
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
      <SlidePage id="personal" openPages={openPages} isOpen={section === "personal"} isPrepared={isPrepared}>
        <PersonalInfoSection profile={displayProfile} shell={shellOf("personal")} />
      </SlidePage>
      <SlidePage id="addresses" openPages={openPages} isOpen={section === "addresses"} isPrepared={isPrepared}>
        <SavedAddressesSection shell={shellOf("addresses")} />
      </SlidePage>
      <SlidePage id="payment" openPages={openPages} isOpen={section === "payment"} isPrepared={isPrepared}>
        <PaymentMethodsSection
          shell={shellOf("payment")}
          onOpenManage={(type) => openWallet(type === "TOPUP" ? "topup" : "withdraw")}
        />
      </SlidePage>
      {(["topup", "withdraw"] as const).map((view) => (
        <SlidePage
          key={view}
          id={view}
          openPages={openPages}
          isOpen={walletView === view}
          isPrepared={isPrepared && section === "payment"}
        >
          <WalletManageView onBack={() => openWallet("main")} defaultType={view === "topup" ? "TOPUP" : "WITHDRAW"} />
        </SlidePage>
      ))}
    </View>
  );
}

export default React.memo(ProfilePage);
