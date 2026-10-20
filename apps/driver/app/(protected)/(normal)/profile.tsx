import React, { useCallback, useEffect, useState } from "react";
import { Pressable, RefreshControl, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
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
import { useLogout } from "@/features/auth/hooks/useLogout";
import {
  DriverKycPanel,
  DriverProfileCard,
  FadeUp,
  ProfileMenuItem,
  useDriverProfile,
} from "@/features/profile";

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

  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    const timer = setTimeout(hide, 500);
    return () => clearTimeout(timer);
  }, [hide]);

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

  return (
    <View className="flex-1 bg-[#F7F7F7]">
      <ScrollView
        className="flex-1"
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            progressViewOffset={insets.top + 68}
            tintColor="#78C841"
            colors={["#78C841"]}
          />
        }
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
            />
            <ProfileMenuItem
              icon={<Bike size={20} color="#4B5563" />}
              label="Phương tiện"
              subLabel={profile.vehicle_type || "Chưa cập nhật"}
            />
            <ProfileMenuItem
              icon={<Landmark size={20} color="#4B5563" />}
              label="Tài khoản ngân hàng"
              subLabel={bankSubLabel}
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
      </ScrollView>
    </View>
  );
}
