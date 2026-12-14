import React, { useCallback } from "react";
import { Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { personPhoto } from "@repo/lib";
import {
  ChevronRight,
  Heart,
  History,
  Home,
  ImageWithFallback,
  LogOut,
  Overlay,
  OverlayBackdrop,
  Pressable,
  type LucideIcon,
} from "@repo/ui";
import { BackdropBlur, SheetEntrance, tabTarget, useIdleReady } from "@repo/app-ui";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { useConfirmLogout } from "@/features/auth/hooks/useConfirmLogout";
import { useCustomerProfile } from "@/features/profile/hooks/useCustomerProfile";
import { useGoTab, type TabPath } from "@/hooks/useGoHome";
import { useMobileBackHandler } from "@/hooks/useMobileBackHandler";
import { TABLET_HEADER } from "@/shared/tablet";
import { MENU_OVERLAY, useUIStore } from "@/store/uiStore";

interface MenuPage {
  id: string;
  label: string;
  icon: LucideIcon;
  path: TabPath;
}

const PAGES: MenuPage[] = [
  { id: "home", label: "Home", icon: Home, path: "/home" },
  { id: "order-history", label: "Order History", icon: History, path: "/order-history" },
  { id: "favorites", label: "Favorites", icon: Heart, path: "/favorites" },
];
const PANEL_FROM = { opacity: 0, translateX: -28, scale: 0.94 };
const PANEL_SPRING = { type: "spring", damping: 20, stiffness: 180 } as const;

/** Opens from the button at the top left of every page on a tablet (web `ProtectedMenuOverlay`). */
function TabletMenu({ onHome }: { onHome: () => void }) {
  const insets = useSafeAreaInsets();
  const isOpen = useUIStore((s) => s.isMenuOpen);
  const setIsOpen = useUIStore((s) => s.setMenuOpen);
  const isPrepared = useIdleReady(1500);
  const { user } = useAuth();
  const { profile } = useCustomerProfile();
  const goTab = useGoTab();
  const logOut = useConfirmLogout();
  const close = useCallback(() => setIsOpen(false), [setIsOpen]);
  useMobileBackHandler(isOpen, close);

  const open = (id: string, path: TabPath) => {
    close();
    tabTarget.set(id);
    // Home may show a list of restaurants, which is left as well
    requestAnimationFrame(() => (id === "home" ? onHome() : goTab(path)));
  };

  const name = user?.name || profile?.user?.name || "Eatzy Customer";

  return (
    <Overlay visible={isOpen} name={MENU_OVERLAY} keepMounted={isPrepared} onRequestClose={close}>
      <OverlayBackdrop className="bg-black/50" onPress={close} />
      <SheetEntrance
        from={PANEL_FROM}
        transition={PANEL_SPRING}
        style={{ position: "absolute", left: 24, top: insets.top + TABLET_HEADER, width: 292 }}
      >
        <View className="overflow-hidden rounded-[32px] border border-white/20">
          <BackdropBlur radius={24} fallbackColor="rgba(38,38,38,0.96)" />
          <View className="absolute inset-0 bg-black/50" />
          <View className="p-3">
            <Pressable
              onPress={() => open("profile", "/profile")}
              accessibilityLabel="Profile"
              className="flex-row items-center gap-3 rounded-3xl p-2 active:scale-[0.98] active:bg-white/10"
            >
              <View className="h-12 w-12 overflow-hidden rounded-2xl border border-white/20">
                <ImageWithFallback
                  src={personPhoto(profile?.user?.avatar, name, profile?.user?.gender)}
                  placeholderMode="avatar"
                  containerClassName="w-full h-full"
                  className="h-full w-full"
                  contentFit="cover"
                />
              </View>
              <View className="min-w-0 flex-1">
                <Text numberOfLines={1} className="text-base font-bold text-white">
                  {name}
                </Text>
                <Text numberOfLines={1} className="text-xs text-white/60">
                  {user?.email || profile?.user?.email || "View your profile"}
                </Text>
              </View>
              <ChevronRight size={18} color="rgba(255,255,255,0.5)" />
            </Pressable>

            <View className="mx-2 my-3 h-px bg-white/10" />
            <Text className="mb-1 px-3 text-[10px] font-bold uppercase tracking-[2px] text-white/50">Menu</Text>
            {PAGES.map(({ id, label, icon, path }) => (
              <MenuRow key={id} icon={icon} label={label} onPress={() => open(id, path)} />
            ))}

            <View className="mx-2 my-2 h-px bg-white/10" />
            <MenuRow
              icon={LogOut}
              label="Log Out"
              isRed
              onPress={() => {
                close();
                logOut();
              }}
            />
          </View>
        </View>
      </SheetEntrance>
    </Overlay>
  );
}

interface MenuRowProps {
  icon: LucideIcon;
  label: string;
  isRed?: boolean;
  onPress: () => void;
}

function MenuRow({ icon: Icon, label, isRed = false, onPress }: MenuRowProps) {
  const ink = isRed ? "#F87171" : "#FFFFFF";
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="menuitem"
      className="h-[52px] flex-row items-center gap-3 rounded-2xl px-2 active:scale-[0.98] active:bg-white/10"
    >
      <View className={`h-10 w-10 items-center justify-center rounded-2xl ${isRed ? "bg-red-500/15" : "bg-white/10"}`}>
        <Icon size={19} color={ink} strokeWidth={2.2} />
      </View>
      <Text className="text-[15px] font-semibold" style={{ color: ink }}>
        {label}
      </Text>
    </Pressable>
  );
}

export default React.memo(TabletMenu);
