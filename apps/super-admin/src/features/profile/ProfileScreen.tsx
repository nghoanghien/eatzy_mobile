import React from "react";
import { ScrollView, Switch, Text, View } from "react-native";
import Constants from "expo-constants";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAppSettingsStore, useAuthStore } from "@repo/store";
import { LogOut, Mail, ShieldCheck, User, Vibrate, useSwipeConfirmation } from "@repo/ui";
import { Avatar } from "@/components/Avatar";
import { Button } from "@/components/Button";
import { Card, InfoRow } from "@/components/Details";
import { NAV_SPACE } from "@/components/ListPage";
import { PageHeader, useHeaderHeight } from "@/components/PageHeader";
import { useLogout } from "@/features/auth/session";
import { useNavOnScroll } from "@/hooks/useNavOnScroll";

const ROLE = "Quản trị viên tối cao";

export function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const paddingTop = useHeaderHeight();
  const onScroll = useNavOnScroll();
  const user = useAuthStore((s) => s.user);
  const hasHaptics = useAppSettingsStore((s) => s.hapticsEnabled);
  const setHaptics = useAppSettingsStore((s) => s.setHapticsEnabled);
  const logout = useLogout();
  const { confirm } = useSwipeConfirmation();

  return (
    <View className="flex-1 bg-[#F7F7F7]">
      <ScrollView
        onScroll={onScroll}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingTop, paddingBottom: NAV_SPACE + insets.bottom }}
        contentContainerClassName="gap-4 px-4"
      >
        <View className="items-center rounded-[32px] bg-[#1A1A1A] px-6 py-8">
          <Avatar name={user?.name} size={92} radius={32} />
          <Text className="mt-4 text-center font-anton text-[28px] leading-[40px] text-white">
            {user?.name ?? "--"}
          </Text>
          <View className="mt-1 flex-row items-center gap-1.5 rounded-full bg-lime-400 px-3 py-1.5">
            <ShieldCheck size={14} color="#1A2E05" strokeWidth={2.6} />
            <Text className="text-xs font-bold text-[#1A2E05]">{ROLE}</Text>
          </View>
        </View>
        <Card title="Tài khoản">
          <InfoRow icon={User} label="Họ và tên" value={user?.name} />
          <InfoRow icon={Mail} label="Email" value={user?.email} canCopy />
          <InfoRow icon={ShieldCheck} label="Vai trò" value={ROLE} />
        </Card>
        <Card title="Ứng dụng">
          <View className="flex-row items-center gap-3">
            <View className="h-10 w-10 items-center justify-center rounded-2xl bg-gray-50">
              <Vibrate size={17} color="#6B7280" strokeWidth={2.2} />
            </View>
            <Text className="flex-1 text-[15px] font-semibold text-gray-900">Rung khi chạm</Text>
            <Switch
              value={hasHaptics}
              onValueChange={setHaptics}
              accessibilityLabel="Rung khi chạm"
              trackColor={{ true: "#A3E635", false: "#E5E7EB" }}
              thumbColor="#FFFFFF"
            />
          </View>
        </Card>
        <View className="flex-row">
          <Button
            look="danger"
            icon={LogOut}
            label="Đăng xuất"
            onPress={() =>
              confirm({
                title: "Đăng xuất?",
                description: "Bạn có chắc chắn muốn đăng xuất khỏi hệ thống?",
                confirmText: "Trượt để đăng xuất",
                type: "danger",
                onConfirm: logout,
              })
            }
          />
        </View>
        <Text className="text-center text-xs font-semibold text-gray-400">
          Eatzy Admin {Constants.expoConfig?.version}
        </Text>
      </ScrollView>
      <PageHeader title="Cá nhân" />
    </View>
  );
}
