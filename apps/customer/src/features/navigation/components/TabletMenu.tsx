import React, { useCallback } from "react";
import { StyleSheet, Text, View } from "react-native";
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
  Transition,
  useOverlayClosing,
  useOverlayName,
  type LucideIcon,
} from "@repo/ui";
import { BackdropBlur, HAS_MORPH, SheetEntrance, tabTarget, useIdleReady } from "@repo/app-ui";
import { MorphGlass, MorphPanel } from "@/components/MorphPanel";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { useConfirmLogout } from "@/features/auth/hooks/useConfirmLogout";
import { useCustomerProfile } from "@/features/profile/hooks/useCustomerProfile";
import { useGoTab, type TabPath } from "@/hooks/useGoHome";
import { useMobileBackHandler } from "@/hooks/useMobileBackHandler";
import { MENU_BUTTON, MenuButtonFace } from "@/features/navigation/components/TabletHeader";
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
const PANEL_WIDTH = 260;
const PANEL_RADIUS = 24;
const PANEL_FROM = { opacity: 0, translateX: -28, scale: 0.94 };
const PANEL_SPRING = { type: "spring", damping: 20, stiffness: 180 } as const;

interface TabletMenuProps {
  /** The button lies over the photo of Home. */
  isDark: boolean;
  onHome: () => void;
}

/** Grows out of the button at the top left of the pages on a tablet (web `ProtectedMenuOverlay`). */
function TabletMenu({ isDark, onHome }: TabletMenuProps) {
  const insets = useSafeAreaInsets();
  const isOpen = useUIStore((s) => s.isMenuOpen);
  const setIsOpen = useUIStore((s) => s.setMenuOpen);
  const isButtonAway = useUIStore((s) => s.isMenuButtonAway);
  const setButtonAway = useUIStore((s) => s.setMenuButtonAway);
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

  const content = (
    <>
      <Pressable
        onPress={() => open("profile", "/profile")}
        accessibilityLabel="Profile"
        className="flex-row items-center border-b border-white/10 p-6 active:bg-white/10"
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
        <View className="ml-4 min-w-0 flex-1">
          <Text numberOfLines={1} className="text-sm font-semibold text-white/90">
            {name}
          </Text>
          <Text numberOfLines={1} className="text-xs text-white/70">
            {user?.email || profile?.user?.email || "View your profile"}
          </Text>
        </View>
        <ChevronRight size={16} color="rgba(255,255,255,0.3)" />
      </Pressable>
      <View className="px-3 py-4">
        <Text className="mb-3 px-4 text-xs font-medium uppercase tracking-wider text-white/50">Menu</Text>
        {PAGES.map(({ id, label, icon, path }) => (
          <MenuRow key={id} icon={icon} label={label} onPress={() => open(id, path)} />
        ))}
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
    </>
  );
  const top = insets.top + TABLET_HEADER + 8;

  return (
    <Overlay
      visible={isOpen}
      name={MENU_OVERLAY}
      keepMounted={isPrepared}
      animationType={HAS_MORPH ? "panel" : "fade"}
      onRequestClose={close}
    >
      <BlurredPage />
      <OverlayBackdrop className="bg-black/30" onPress={close} />
      {HAS_MORPH ? (
        <MorphPanel
          button={[MENU_BUTTON.left, insets.top + MENU_BUTTON.top, MENU_BUTTON.size, MENU_BUTTON.size, 16]}
          buttonFace={<MenuButtonFace isDark={isDark} />}
          left={MENU_BUTTON.left}
          top={top}
          width={PANEL_WIDTH}
          radius={PANEL_RADIUS}
          isButtonAway={isButtonAway}
          setButtonAway={setButtonAway}
        >
          {content}
        </MorphPanel>
      ) : (
        <SheetEntrance
          from={PANEL_FROM}
          transition={PANEL_SPRING}
          style={{ position: "absolute", left: MENU_BUTTON.left, top, width: PANEL_WIDTH }}
        >
          <View className="overflow-hidden rounded-[24px] border border-white/20">
            <MorphGlass />
            {content}
          </View>
        </SheetEntrance>
      )}
    </Overlay>
  );
}

/** Web: `backdrop-blur-md` on the backdrop. */
function BlurredPage() {
  return (
    <Transition name={useOverlayName()} isOpen={!useOverlayClosing()} kind="fade" closedOpacity={0} duration={250}>
      <View pointerEvents="none" collapsable={false} style={StyleSheet.absoluteFill}>
        <BackdropBlur radius={12} fallbackColor="rgba(0,0,0,0.3)" />
      </View>
    </Transition>
  );
}

interface MenuRowProps {
  icon: LucideIcon;
  label: string;
  isRed?: boolean;
  onPress: () => void;
}

function MenuRow({ icon: Icon, label, isRed = false, onPress }: MenuRowProps) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="menuitem"
      className={`h-[56px] flex-row items-center gap-3 rounded-2xl px-4 ${isRed ? "active:bg-red-500/10" : "active:bg-white/10"}`}
    >
      <Icon size={20} color={isRed ? "#F87171" : "rgba(255,255,255,0.8)"} />
      <Text className="text-sm font-semibold text-white/90">{label}</Text>
    </Pressable>
  );
}

export default React.memo(TabletMenu);
