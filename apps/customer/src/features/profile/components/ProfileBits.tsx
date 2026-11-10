import React from "react";
import { Text, View } from "react-native";
import type { ICustomerProfileDisplay } from "@repo/types";
import { ChevronRight, ImageWithFallback, MotiView, ShieldCheck, Pressable } from "@repo/ui";
import { useAuth } from "@/features/auth/hooks/useAuth";

/** Avatar + name + email summary card at the top of the Profile tab. */
export function CustomerProfileCard({ profile }: { profile: ICustomerProfileDisplay }) {
  const { user } = useAuth();
  const displayName = user?.name || profile.name;
  const displayEmail = user?.email || profile.email;

  return (
    <View
      className="bg-white rounded-[32px] p-3 border border-gray-100/50 flex-row items-center gap-5 overflow-hidden"
      style={{ boxShadow: "0 4px 20px rgba(0,0,0,0.03)" }}
    >
      <View className="absolute top-0 right-0 w-32 h-32 bg-lime-500/5 rounded-full -mr-16 -mt-16" />
      <View>
        <View
          className="w-20 h-20 rounded-full overflow-hidden border-4 border-[#F7F7F7]"
          style={{ boxShadow: "0 2px 10px rgba(0,0,0,0.15)" }}
        >
          <ImageWithFallback
            src={profile.profilePhoto}
            placeholderMode="avatar"
            containerClassName="w-full h-full"
            className="w-full h-full"
            contentFit="cover"
          />
        </View>
        <View className="absolute -bottom-1 -right-1 w-7 h-7 bg-lime-500 rounded-xl border-4 border-white items-center justify-center">
          <ShieldCheck size={12} color="#fff" strokeWidth={3} />
        </View>
      </View>
      <View className="flex-1 min-w-0">
        <Text numberOfLines={1} className="text-xl font-anton font-bold text-[#1A1A1A] mb-1">
          {displayName}
        </Text>
        <Text numberOfLines={1} className="text-[13px] font-medium text-gray-400 opacity-80">
          {displayEmail || "Chưa cập nhật email"}
        </Text>
      </View>
    </View>
  );
}

interface ProfileMenuItemProps {
  icon: React.ReactNode;
  label: string;
  subLabel?: string;
  onPress?: () => void;
  isDestructive?: boolean;
}

export function ProfileMenuItem({ icon, label, subLabel, onPress, isDestructive = false }: ProfileMenuItemProps) {
  return (
    <Pressable
      onPress={onPress}
      className="flex-row items-center justify-between p-4 bg-white rounded-3xl border border-gray-100 active:scale-[0.98]"
      style={{ boxShadow: "0 2px 8px rgba(0,0,0,0.02)" }}
    >
      <View className="flex-row items-center gap-4 flex-1">
        <View
          className={`w-10 h-10 rounded-full items-center justify-center ${isDestructive ? "bg-red-50" : "bg-gray-50"}`}
        >
          {icon}
        </View>
        <View className="flex-1">
          <Text className={`font-bold text-sm ${isDestructive ? "text-red-600" : "text-[#1A1A1A]"}`}>{label}</Text>
          {subLabel ? <Text className="text-xs text-gray-400 font-medium">{subLabel}</Text> : null}
        </View>
      </View>
      <ChevronRight size={20} color="#D1D5DB" />
    </Pressable>
  );
}

/** Staggered fade-up wrapper used by the profile groups. */
export function FadeUp({ delay = 0, children }: { delay?: number; children: React.ReactNode }) {
  return (
    <MotiView
      from={{ opacity: 0, translateY: 20 }}
      animate={{ opacity: 1, translateY: 0 }}
      transition={{ type: "timing", duration: 400, delay }}
    >
      {children}
    </MotiView>
  );
}
