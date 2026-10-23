import React, { useCallback, useEffect, useState } from "react";
import { Pressable, RefreshControl, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  AlertCircle,
  AnimatePresence,
  ArrowLeft,
  Bell,
  Bike,
  HelpCircle,
  Landmark,
  LogOut,
  MotiView,
  ShieldCheck,
  User,
  useLoading,
  useSwipeConfirmation,
} from "@repo/ui";
import { EmptyState } from "@/components/ui/EmptyState";
import { useLogout } from "@/features/auth/hooks/useLogout";
import {
  BankInfoSection,
  DriverKycPanel,
  DriverProfileCard,
  FadeUp,
  NotificationSettingsSection,
  PersonalInfoSection,
  ProfileMenuItem,
  ProfileSectionShimmer,
  VehicleInfoSection,
  useDriverProfile,
} from "@/features/profile";
import { FadeMask } from "@/components/ui/FadeMask";
import { useMobileBackHandler } from "@/hooks/useMobileBackHandler";
import { useUIStore } from "@/store/uiStore";

type MobileSection = "personal" | "vehicle" | "bank" | "notifications";

const SECTION_META: Record<MobileSection, { title: string; subtitle: string }> = {
  personal: {
    title: "PERSONAL INFO",
    subtitle: "Manage your biography and profile",
  },
  vehicle: {
    title: "VEHICLE DETAILS",
    subtitle: "Your registered vehicle information",
  },
  bank: {
    title: "BANKING DETAILS",
    subtitle: "Manage your payment and withdrawal account",
  },
  notifications: {
    title: "NOTIFICATION SETTINGS",
    subtitle: "Configure how you receive app alerts",
  },
};

const PAGE_SPRING = {
  type: "spring",
  damping: 25,
  stiffness: 180,
  mass: 0.8,
} as const;

/**
 * Driver Profile screen.
 */
export default function ProfilePage() {
  const insets = useSafeAreaInsets();
  const { confirm } = useSwipeConfirmation();
  const { show, hide } = useLoading();
  const {
    profile,
    isLoading,
    isError,
    refresh,
    submitKycRevision,
    getKycHistory,
  } = useDriverProfile();
  const { handleLogout: performLogout } = useLogout();

  const setBottomNavVisible = useUIStore((s) => s.setBottomNavVisible);
  const setHeaderVisible = useUIStore((s) => s.setHeaderVisible);

  const [activeSection, setActiveSection] = useState<MobileSection | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const isSubPageOpen = activeSection !== null;

  useMobileBackHandler(isSubPageOpen, () => {
    setActiveSection(null);
  });

  useEffect(() => {
    const timer = setTimeout(hide, 500);
    return () => clearTimeout(timer);
  }, [hide]);

  // Sub-pages are full screen: hide global DriverHeader and floating BottomNav
  useEffect(() => {
    setBottomNavVisible(!isSubPageOpen);
    setHeaderVisible(!isSubPageOpen);
    return () => {
      setBottomNavVisible(true);
      setHeaderVisible(true);
    };
  }, [isSubPageOpen, setBottomNavVisible, setHeaderVisible]);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await refresh();
    } finally {
      setRefreshing(false);
    }
  }, [refresh]);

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

  if (isLoading) {
    return (
      <View
        className="flex-1 bg-[#F7F7F7] px-8"
        style={{ paddingTop: insets.top + 112 }}
      >
        <Text className="text-sm text-gray-500">Loading profile…</Text>
      </View>
    );
  }

  if (isError || !profile) {
    return (
      <View
        className="flex-1 bg-[#F7F7F7] px-8 gap-3"
        style={{ paddingTop: insets.top + 112 }}
      >
        <Text className="text-sm text-gray-700">Unable to load your profile.</Text>
        <Pressable
          onPress={() => void refresh()}
          className="self-start px-4 py-2 rounded-xl bg-black active:opacity-80"
        >
          <Text className="text-sm font-semibold text-white">Retry</Text>
        </Pressable>
      </View>
    );
  }

  const bankSubLabel = profile.bank_name
    ? `${profile.bank_name} **** ${profile.bank_account_number?.slice(-4) || ""}`
    : "Chưa cập nhật";

  const refreshControl = (
    <RefreshControl
      refreshing={refreshing}
      onRefresh={handleRefresh}
      progressViewOffset={insets.top}
      tintColor="#78C841"
      colors={["#78C841"]}
    />
  );

  return (
    <View className="flex-1 bg-[#F7F7F7]">
      <ScrollView
        className="flex-1"
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        refreshControl={refreshControl}
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingTop: insets.top + 72,
          paddingBottom: 160,
          gap: 32,
        }}
      >
        <DriverKycPanel
          profile={profile}
          onSaved={refresh}
          onSubmitRevision={submitKycRevision}
          onLoadHistory={getKycHistory}
        />

        {/* Main Profile Card */}
        <MotiView
          from={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ type: "timing", duration: 500 }}
        >
          <DriverProfileCard profile={profile} />
        </MotiView>

        {/* Account Settings */}
        <FadeUp delay={100}>
          <Text className="text-sm font-bold text-gray-400 uppercase tracking-widest mb-4 pl-2">
            Tài khoản
          </Text>
          <View className="gap-1">
            <ProfileMenuItem
              icon={<User size={20} color="#4B5563" />}
              label="Thông tin cá nhân"
              subLabel="Chỉnh sửa hồ sơ"
              onPress={() => setActiveSection("personal")}
            />
            <ProfileMenuItem
              icon={<Bike size={20} color="#4B5563" />}
              label="Phương tiện"
              subLabel={profile.vehicle_type || "Chưa cập nhật"}
              onPress={() => setActiveSection("vehicle")}
            />
            <ProfileMenuItem
              icon={<Landmark size={20} color="#4B5563" />}
              label="Tài khoản ngân hàng"
              subLabel={bankSubLabel}
              onPress={() => setActiveSection("bank")}
            />
          </View>
        </FadeUp>

        {/* App Settings */}
        <FadeUp delay={200}>
          <Text className="text-sm font-bold text-gray-400 uppercase tracking-widest mb-4 pl-2">
            Ứng dụng
          </Text>
          <View className="gap-1">
            <ProfileMenuItem
              icon={<Bell size={20} color="#4B5563" />}
              label="Cài đặt thông báo"
              subLabel="Tùy chỉnh các loại cảnh báo"
              onPress={() => setActiveSection("notifications")}
            />
            <ProfileMenuItem
              icon={<ShieldCheck size={20} color="#4B5563" />}
              label="Bảo mật & Quyền riêng tư"
            />
            <ProfileMenuItem
              icon={<HelpCircle size={20} color="#4B5563" />}
              label="Trung tâm trợ giúp"
            />
          </View>
        </FadeUp>

        {/* Logout */}
        <FadeUp delay={300}>
          <ProfileMenuItem
            icon={<LogOut size={20} color="#EF4444" />}
            label="Đăng xuất"
            subLabel="v1.0.2"
            isDestructive
            onPress={handleLogout}
          />
        </FadeUp>
      </ScrollView >

      {/* Sub page */}
      <AnimatePresence>
        {activeSection !== null && (
          <MotiView
            key="sub-page"
            from={{ translateX: 500 }}
            animate={{ translateX: 0 }}
            exit={{ translateX: 500 }}
            transition={PAGE_SPRING}
            className="absolute inset-0 bg-[#F7F7F7]"
          >
            <ScrollView
              className="flex-1"
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              refreshControl={refreshControl}
              stickyHeaderIndices={[0]}
              contentContainerStyle={{
                paddingHorizontal: 12,
                paddingBottom: insets.bottom + 80,
              }}
            >
              <FadeMask>
                <View
                  className="bg-[#F7F7F7]/95 py-4 mb-2 -mx-3 px-3"
                  style={{ paddingTop: insets.top + 16 }}
                >
                  <View className="flex-row items-center gap-4">
                    <Pressable
                      onPress={() => setActiveSection(null)}
                      className="w-10 h-10 rounded-full bg-white border border-gray-100 items-center justify-center active:scale-90 shrink-0"
                      style={{ boxShadow: "0 1px 2px rgba(0,0,0,0.05)" }}
                    >
                      <ArrowLeft size={20} color="#374151" />
                    </Pressable>
                    <View className="flex-1 min-w-0">
                      <Text
                        className="text-[32px] font-bold text-[#1A1A1A] font-anton uppercase tracking-tight"
                        style={{ lineHeight: 36 }}
                      >
                        {SECTION_META[activeSection].title}
                      </Text>
                      <Text className="text-sm font-medium text-gray-500 mt-0.5">
                        {SECTION_META[activeSection].subtitle}
                      </Text>
                    </View>
                  </View>
                </View>
              </FadeMask>

              {isLoading ? (
                <ProfileSectionShimmer type={activeSection} />
              ) : isError ? (
                <EmptyState
                  icon={AlertCircle}
                  title="Hệ thống đang bận"
                  description="Đã có lỗi xảy ra khi kết nối máy chủ. Vui lòng kiểm tra lại kết nối và thử lại sau ít phút."
                  buttonText="Thử lại"
                  onButtonPress={() => void handleRefresh()}
                  className="py-20"
                />
              ) : !profile ? (
                <EmptyState
                  icon={User}
                  title="Chưa kích hoạt hồ sơ"
                  description="Chúng tôi không tìm thấy hồ sơ tài xế liên kết với tài khoản này. Vui lòng liên hệ quản trị viên."
                  className="py-20"
                />
              ) : (
                <>
                  {activeSection === "personal" && <PersonalInfoSection profile={profile} />}
                  {activeSection === "vehicle" && <VehicleInfoSection profile={profile} />}
                  {activeSection === "bank" && <BankInfoSection profile={profile} />}
                  {activeSection === "notifications" && <NotificationSettingsSection />}
                </>
              )}
            </ScrollView>
          </MotiView>
        )}
      </AnimatePresence>
    </View >
  );
}
