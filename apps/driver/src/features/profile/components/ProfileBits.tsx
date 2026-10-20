import React from "react";
import { Pressable, Text, View } from "react-native";
import { useAuthStore } from "@repo/store";
import { ChevronRight, ImageWithFallback, MotiView, ShieldCheck } from "@repo/ui";
import type { DriverProfileWithKyc } from "../data/mockProfileData";

const DEFAULT_AVATAR = "https://i.pravatar.cc/150?img=11";

/** Avatar + name + license plate summary card at the top of the Driver Profile tab. */
export function DriverProfileCard({ profile }: { profile: DriverProfileWithKyc | null }) {
  const user = useAuthStore((s) => s.user);
  const displayName = profile?.user?.name || user?.name || "Not logged in";
  const displayInfo = profile?.vehicle_license_plate || "No license plate";
  const avatarUrl = profile?.profile_photo || DEFAULT_AVATAR;

  return (
    <View
      className="bg-white rounded-[32px] p-3 border border-gray-100 flex-row items-center gap-5 overflow-hidden relative"
      style={{ boxShadow: "0 8px 32px rgba(0,0,0,0.03)" }}
    >
      {/* Abstract Background Accent */}
      <View className="absolute top-0 right-0 w-32 h-32 bg-primary/5 rounded-full -mr-16 -mt-16" />

      {/* Avatar & Verified Badge */}
      <View className="relative shrink-0">
        <View
          className="w-20 h-20 rounded-full overflow-hidden border-4 border-[#F7F7F7]"
          style={{ boxShadow: "0 6px 16px rgba(0,0,0,0.2)" }}
        >
          <ImageWithFallback
            src={avatarUrl}
            placeholderMode="avatar"
            className="w-full h-full"
            contentFit="cover"
          />
        </View>
        <View
          className="absolute -bottom-1 -right-1 bg-primary rounded-xl border-4 border-white items-center justify-center"
          style={{ boxShadow: "0 4px 10px rgba(0,0,0,0.12)", height: 24, width: 24, }}
        >
          <ShieldCheck size={12} color="#FFFFFF" strokeWidth={3} />
        </View>
      </View>

      {/* Name & License Plate */}
      <View className="flex-1 min-w-0">
        <Text
          numberOfLines={1}
          className="text-xl font-anton font-bold text-[#1A1A1A] leading-tight mb-1"
        >
          {displayName}
        </Text>
        <Text
          numberOfLines={1}
          className="text-[13px] font-medium text-gray-400 opacity-80"
        >
          {displayInfo}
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

export function ProfileMenuItem({
  icon,
  label,
  subLabel,
  onPress,
  isDestructive = false,
}: ProfileMenuItemProps) {
  return (
    <Pressable
      onPress={onPress}
      className="w-full flex-row items-center justify-between bg-white rounded-3xl border border-gray-100 active:scale-[0.98]"
      style={{ boxShadow: "0 2px 8px rgba(0,0,0,0.02)", padding: 16 }}
    >
      <View className="flex-row items-center gap-4 flex-1 min-w-0">
        <View
          className={`w-10 h-10 rounded-full items-center justify-center shrink-0 
            ${isDestructive ? "bg-red-50" : "bg-gray-50"
          }`}
        >
          {icon}
        </View>
        <View className="flex-1 min-w-0">
          <Text
            numberOfLines={1}
            className={`font-bold text-sm ${isDestructive ? "text-red-600" : "text-[#1A1A1A]"
              }`}
          >
            {label}
          </Text>
          {subLabel ? (
            <Text numberOfLines={1} className="text-xs text-gray-400 font-medium">
              {subLabel}
            </Text>
          ) : null}
        </View>
      </View>
      <ChevronRight size={20} color="#D1D5DB" />
    </Pressable>
  );
}

/** Staggered fade-up wrapper used by the profile groups. */
export function FadeUp({
  delay = 0,
  children,
}: {
  delay?: number;
  children: React.ReactNode;
}) {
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
