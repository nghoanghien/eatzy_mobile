import React, { useCallback, useEffect, useState } from "react";
import { Pressable, RefreshControl, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  AnimatePresence,
  ArrowLeft,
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
import { FadeMask } from "@/components/ui/FadeMask";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { useLogout } from "@/features/auth/hooks/useLogout";
import { CustomerProfileCard, FadeUp, ProfileMenuItem } from "@/features/profile/components/ProfileBits";
import PaymentMethodsSection from "@/features/profile/components/sections/PaymentMethodsSection";
import PersonalInfoSection from "@/features/profile/components/sections/PersonalInfoSection";
import SavedAddressesSection from "@/features/profile/components/sections/SavedAddressesSection";
import WalletManageView from "@/features/profile/components/sections/WalletManageView";
import { mockCustomerProfile } from "@/features/profile/data/mockProfileData";
import { useCustomerAddresses } from "@/features/profile/hooks/useCustomerAddresses";
import { useCustomerProfile } from "@/features/profile/hooks/useCustomerProfile";
import { useCustomerWalletTransactions } from "@/features/profile/hooks/useCustomerWalletTransactions";
import { useMobileBackHandler } from "@/hooks/useMobileBackHandler";
import { useUIStore } from "@/store/uiStore";

type MobileSection = "personal" | "addresses" | "payment";
type WalletView = "main" | "topup" | "withdraw";

const SECTION_META: Record<MobileSection, { title: string; subtitle: string }> = {
  personal: { title: "PERSONAL INFO", subtitle: "Manage your biography and profile" },
  addresses: { title: "SAVED ADDRESSES", subtitle: "Your delivery locations" },
  payment: { title: "WALLET & PAYMENT", subtitle: "Manage your balance and transactions" },
};

const PAGE_SPRING = { type: "spring", damping: 25, stiffness: 180, mass: 0.8 } as const;

export default function ProfilePage() {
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
  const [refreshing, setRefreshing] = useState(false);

  const isSubPageOpen = section !== null || walletView !== "main";

  useMobileBackHandler(isSubPageOpen, () => {
    if (walletView !== "main") setWalletView("main");
    else setSection(null);
  });

  useEffect(() => {
    const timer = setTimeout(hide, 500);
    return () => clearTimeout(timer);
  }, [hide]);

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
    setRefreshing(true);
    try {
      if (section === "personal") await refreshProfile();
      else if (section === "addresses") await refreshAddresses();
      else if (section === "payment") await refreshWallet();
      else await refreshUser();
    } finally {
      setRefreshing(false);
    }
  }, [section, refreshProfile, refreshAddresses, refreshWallet, refreshUser]);

  const refreshControl = <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor="#78C841" progressViewOffset={insets.top} />;

  return (
    <View className="flex-1 bg-[#F7F7F7] overflow-hidden">
      {/* Main menu */}
      <ScrollView
        className="flex-1"
        showsVerticalScrollIndicator={false}
        refreshControl={refreshControl}
        contentContainerStyle={{ paddingHorizontal: 16, paddingTop: insets.top + 72, paddingBottom: 160, gap: 32 }}
      >
        <MotiView from={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ type: "timing", duration: 500 }}>
          <CustomerProfileCard profile={displayProfile} />
        </MotiView>

        <FadeUp delay={100}>
          <Text className="text-sm font-bold text-gray-400 uppercase tracking-widest mb-4 pl-2">Account</Text>
          <View className="gap-1">
            <ProfileMenuItem icon={<User size={20} color="#4B5563" />} label="Personal Info" subLabel="Edit Profile" onPress={() => setSection("personal")} />
            <ProfileMenuItem icon={<MapPin size={20} color="#4B5563" />} label="Saved Addresses" subLabel="Home, Office" onPress={() => setSection("addresses")} />
            <ProfileMenuItem icon={<CreditCard size={20} color="#4B5563" />} label="Wallet & Payment" subLabel="Top-up, History" onPress={() => setSection("payment")} />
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
          <ProfileMenuItem icon={<LogOut size={20} color="#EF4444" />} label="Log Out" subLabel="v2.4.8" isDestructive onPress={handleLogout} />
        </FadeUp>
      </ScrollView>

      {/* Sub page */}
      <AnimatePresence>
        {section !== null && (
          <MotiView
            key="sub-page"
            from={{ translateX: 500 }}
            animate={{ translateX: 0 }}
            exit={{ translateX: 500 }}
            transition={PAGE_SPRING}
            className="absolute inset-0 bg-[#F7F7F7]"
          >
            {section === "payment" && walletView !== "main" ? (
              <WalletManageView balance={0} onBack={() => setWalletView("main")} defaultType={walletView === "topup" ? "TOPUP" : "WITHDRAW"} />
            ) : (
              <ScrollView
                className="flex-1"
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
                refreshControl={refreshControl}
                stickyHeaderIndices={[0]}
                contentContainerStyle={{ paddingHorizontal: 12, paddingBottom: insets.bottom + 80 }}
              >
                <FadeMask>
                <View className="bg-[#F7F7F7]/95 py-4 mb-2 -mx-3 px-3" style={{ paddingTop: insets.top + 16 }}>
                  <View className="flex-row items-center gap-4">
                    <Pressable onPress={() => setSection(null)} className="w-10 h-10 rounded-full bg-white border border-gray-100 items-center justify-center active:scale-90">
                      <ArrowLeft size={20} color="#374151" />
                    </Pressable>
                    <View className="flex-1">
                      <Text className="text-[32px] font-bold text-[#1A1A1A] font-anton uppercase" style={{ lineHeight: 36 }}>
                        {SECTION_META[section].title}
                      </Text>
                      <Text className="text-sm font-medium text-gray-500 mt-0.5">{SECTION_META[section].subtitle}</Text>
                    </View>
                  </View>
                </View>
                </FadeMask>

                {section === "personal" && <PersonalInfoSection profile={displayProfile} />}
                {section === "addresses" && <SavedAddressesSection />}
                {section === "payment" && (
                  <PaymentMethodsSection onOpenManage={(type) => setWalletView(type === "TOPUP" ? "topup" : "withdraw")} />
                )}
              </ScrollView>
            )}
          </MotiView>
        )}
      </AnimatePresence>
    </View>
  );
}
