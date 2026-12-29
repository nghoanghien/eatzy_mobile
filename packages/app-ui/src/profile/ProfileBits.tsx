import React from "react";
import { Text, View } from "react-native";
import { personPhoto } from "@repo/lib";
import {
  Camera,
  ChevronRight,
  ImageWithFallback,
  LoadingSpinner,
  MotiView,
  Pressable,
  ShieldCheck,
  type LucideIcon,
} from "@repo/ui";

interface ProfileCardProps {
  name: string;
  /** Under the name: the email address. */
  note: string;
  photo?: string;
  /** For the drawing of who has no photo. */
  gender?: string | null;
  /** Instead of the photo. */
  picture?: React.ReactNode;
  /** To choose another photo: the badge becomes a button. */
  onChangePhoto?: () => void;
  isSending?: boolean;
}

/** Avatar + name + email summary card at the top of the Profile tab. */
export function ProfileCard({ name, note, photo, gender, picture, onChangePhoto, isSending }: ProfileCardProps) {
  return (
    <View className="bg-white rounded-[32px]" style={{ boxShadow: "0 4px 20px rgba(0,0,0,0.03)" }}>
      <View
        renderToHardwareTextureAndroid
        className="rounded-[32px] p-3 border border-gray-100/50 flex-row items-center gap-5 overflow-hidden"
      >
        <View className="absolute top-0 right-0 w-32 h-32 bg-lime-500/5 rounded-full -mr-16 -mt-16" />
        <View>
          <View
            className="w-20 h-20 rounded-full overflow-hidden border-4 border-[#F7F7F7]"
            style={{ boxShadow: "0 2px 10px rgba(0,0,0,0.15)" }}
          >
            {picture ?? (
              <ImageWithFallback
                src={personPhoto(photo, name, gender)}
                placeholderMode="avatar"
                containerClassName="w-full h-full"
                className="w-full h-full"
                contentFit="cover"
              />
            )}
          </View>
          {onChangePhoto ? (
            <Pressable
              onPress={onChangePhoto}
              disabled={isSending}
              hitSlop={12}
              accessibilityRole="button"
              accessibilityLabel="Change profile photo"
              className="absolute -bottom-1 -right-1 w-9 h-9 bg-lime-500 rounded-xl border-4 border-white items-center justify-center active:scale-90"
            >
              {isSending ? (
                <LoadingSpinner size={14} color="#fff" />
              ) : (
                <Camera size={14} color="#fff" strokeWidth={2.5} />
              )}
            </Pressable>
          ) : (
            <View className="absolute -bottom-1 -right-1 w-7 h-7 bg-lime-500 rounded-xl border-4 border-white items-center justify-center">
              <ShieldCheck size={12} color="#fff" strokeWidth={3} />
            </View>
          )}
        </View>
        <View className="flex-1 min-w-0">
          <Text numberOfLines={1} className="text-xl font-anton font-bold text-[#1A1A1A] mb-1">
            {name}
          </Text>
          <Text numberOfLines={1} className="text-[13px] font-medium text-gray-400 opacity-80">
            {note}
          </Text>
        </View>
      </View>
    </View>
  );
}

/** Name of a group of menu items. */
export function ProfileHeading({ children }: { children: string }) {
  return <Text className="text-sm font-bold text-gray-400 uppercase tracking-widest mb-4 pl-2">{children}</Text>;
}

/** One fact on a sub page, in the box that its field has while it is being changed. */
export function ProfileValue({ icon: Icon, text }: { icon: LucideIcon; text: string }) {
  return (
    <View
      className="h-14 flex-row items-center gap-4 px-5 rounded-3xl bg-[#F8FAFC]"
      style={{ boxShadow: "inset 0 0 20px rgba(0,0,0,0.03)" }}
    >
      <Icon size={20} color="#9CA3AF" />
      <Text numberOfLines={1} className="flex-1 text-[#1A1A1A] font-bold text-base">
        {text}
      </Text>
    </View>
  );
}

interface ProfileMenuItemProps {
  icon: React.ReactNode;
  label: string;
  subLabel?: string;
  onPress?: () => void;
  isDestructive?: boolean;
  /** Instead of the arrow, for example a switch. */
  aside?: React.ReactNode;
}

export function ProfileMenuItem({
  icon,
  label,
  subLabel,
  onPress,
  isDestructive = false,
  aside,
}: ProfileMenuItemProps) {
  return (
    <Pressable
      onPress={onPress}
      className="bg-white rounded-3xl active:scale-[0.98]"
      style={{ boxShadow: "0 2px 8px rgba(0,0,0,0.02)" }}
    >
      {/* One picture while the page scrolls */}
      <View
        renderToHardwareTextureAndroid
        className="flex-row items-center justify-between p-4 rounded-3xl border border-gray-100"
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
        {aside ?? <ChevronRight size={20} color="#D1D5DB" />}
      </View>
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
