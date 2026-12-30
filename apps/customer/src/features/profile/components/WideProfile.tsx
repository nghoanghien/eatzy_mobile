import React from "react";
import { ScrollView, Text, View, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  Bell,
  CreditCard,
  HelpCircle,
  LogOut,
  MapPin,
  MotiView,
  PieChart,
  Pressable,
  ShieldCheck,
  User,
} from "@repo/ui";
import type { LucideIcon } from "@repo/ui";
import { RailContext, webTiming } from "@repo/app-ui";
import { TABLET_HEADER } from "@/shared/tablet";

export type ProfileSection = "personal" | "addresses" | "payment" | "spending" | "notifications" | "security" | "help";

interface WideProfileProps {
  /** With the name and the photo. */
  card: React.ReactNode;
  section: ProfileSection;
  onSection: (section: ProfileSection) => void;
  onLogout: () => void;
  /** `WidePage`s. */
  children: React.ReactNode;
}

const SIDE = 24;
const GAP = 14;
const SECTIONS: { id: ProfileSection; label: string; icon: LucideIcon }[] = [
  { id: "personal", label: "Personal Info", icon: User },
  { id: "addresses", label: "Saved Addresses", icon: MapPin },
  { id: "payment", label: "Wallet & Payment", icon: CreditCard },
  { id: "spending", label: "Spending", icon: PieChart },
];
const APP_SECTIONS: typeof SECTIONS = [
  { id: "notifications", label: "Notification Settings", icon: Bell },
  { id: "security", label: "Security & Privacy", icon: ShieldCheck },
  { id: "help", label: "Help Center", icon: HelpCircle },
];
const SOFT_SHADOW = { boxShadow: "0 4px 20px rgba(0,0,0,0.03)" };

/** The Profile tab of a tablet: what there is at the left, the chosen page at the right (web `ProfilePage`). */
export function WideProfile({ card, section, onSection, onLogout, children }: WideProfileProps) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const menuWidth = width >= 1000 ? 340 : 272;
  const rowOf = ({ id, label, icon }: (typeof SECTIONS)[number]) => (
    <MenuRow key={id} icon={icon} label={label} isOn={section === id} onPress={() => onSection(id)} />
  );

  return (
    <View
      className="flex-1 flex-row bg-[#F7F7F7]"
      style={{
        paddingTop: insets.top + TABLET_HEADER + 10,
        paddingBottom: insets.bottom + 16,
        paddingHorizontal: SIDE,
        gap: GAP,
      }}
    >
      <View style={{ width: menuWidth, gap: GAP }}>
        {card}
        <View className="flex-1 rounded-[32px] border border-gray-100/50 bg-white" style={SOFT_SHADOW}>
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ flexGrow: 1, padding: 12, paddingTop: 16 }}
          >
            <Caption>Account Settings</Caption>
            {SECTIONS.map(rowOf)}
            <View className="mx-3 my-3 h-px bg-gray-100" />
            <Caption>App &amp; Support</Caption>
            {APP_SECTIONS.map(rowOf)}
            <View className="mt-auto">
              <View className="mx-3 my-2 h-px bg-gray-100" />
              <MenuRow icon={LogOut} label="Log Out" isRed onPress={onLogout} />
            </View>
          </ScrollView>
        </View>
      </View>

      {/* What is in the panel counts its columns from the width of that */}
      <RailContext.Provider value={menuWidth + 2 * SIDE + GAP}>
        <View className="flex-1 overflow-hidden rounded-[40px] border border-gray-100/50 bg-white" style={SOFT_SHADOW}>
          {children}
        </View>
      </RailContext.Provider>
    </View>
  );
}

const Caption = ({ children }: { children: React.ReactNode }) => (
  <Text className="mb-1.5 px-3 text-[11px] font-bold uppercase tracking-widest text-gray-400">{children}</Text>
);

interface MenuRowProps {
  icon: LucideIcon;
  label: string;
  isOn?: boolean;
  isRed?: boolean;
  onPress?: () => void;
}

function MenuRow({ icon: Icon, label, isOn = false, isRed = false, onPress }: MenuRowProps) {
  const ink = isRed ? "#EF4444" : isOn ? "#1A1A1A" : "#6B7280";
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: isOn }}
      className={`h-14 flex-row items-center gap-3 rounded-[24px] px-2 active:scale-[0.98] ${
        isOn ? "bg-slate-100" : "active:bg-slate-50"
      }`}
    >
      <View
        className={`h-10 w-10 items-center justify-center rounded-2xl ${
          isRed ? "bg-red-50" : isOn ? "bg-slate-200" : "bg-slate-50"
        }`}
      >
        <Icon size={20} color={ink} strokeWidth={isOn ? 2.6 : 2} />
      </View>
      <Text
        numberOfLines={1}
        className={`flex-1 text-[15px] ${isOn || isRed ? "font-bold" : "font-medium"}`}
        style={{ color: ink }}
      >
        {label}
      </Text>
    </Pressable>
  );
}

interface WidePageProps {
  isOpen: boolean;
  /** Build it now, out of sight, for a later tap. */
  isPrepared: boolean;
  children: React.ReactNode;
}

const SHOWN = { opacity: 1, scale: 1, translateY: 0 };
const HIDDEN = { opacity: 0, scale: 0.98, translateY: 10 };

/** One page of the panel. They change places by fading. */
export function WidePage({ isOpen, isPrepared, children }: WidePageProps) {
  if (!isOpen && !isPrepared) return null;
  return (
    <MotiView
      from={HIDDEN}
      animate={isOpen ? SHOWN : HIDDEN}
      transition={webTiming(isOpen ? 350 : 150)}
      pointerEvents={isOpen ? "auto" : "none"}
      importantForAccessibility={isOpen ? "auto" : "no-hide-descendants"}
      className="absolute inset-0 bg-white"
      style={{ zIndex: isOpen ? 1 : 0 }}
    >
      {children}
    </MotiView>
  );
}
