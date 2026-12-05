import React, { useEffect, useRef, useState } from "react";
import { Animated, Easing, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { History, Heart, Home, MotiView, Pressable, Truck, User, type LucideIcon, playUiSound } from "@repo/ui";
import { GlassBar, tabTarget, usePageSide } from "@repo/app-ui";
import { useCurrentOrders } from "@/features/orders/hooks/useCurrentOrders";
import { useUIStore } from "@/store/uiStore";

interface BottomNavProps {
  /** The page on top. */
  pathname: string;
  onCurrentOrdersPress: () => void;
  isOrdersOpen?: boolean;
  /** The page has no bottom bar. */
  hidden?: boolean;
}

interface Tab {
  id: string;
  name: string;
  icon: LucideIcon;
  path?: "/order-history" | "/home" | "/favorites" | "/profile";
}

const TABS: Tab[] = [
  { id: "orders", name: "Orders", icon: Truck },
  { id: "order-history", name: "History", icon: History, path: "/order-history" },
  { id: "home", name: "Home", icon: Home, path: "/home" },
  { id: "favorites", name: "Favorites", icon: Heart, path: "/favorites" },
  { id: "profile", name: "Profile", icon: User, path: "/profile" },
];

/** Tailwind `transition-all duration-300` */
const TRANSITION = { duration: 300, easing: Easing.bezier(0.4, 0, 0.2, 1), useNativeDriver: true };
/** Just enough to be out of sight. With the 200px of the web half of the way back is spent below the screen. */
const BAR_REACH = 120;
const BAR_SPRING = { stiffness: 100, damping: 20, mass: 1, overshootClamping: true, useNativeDriver: true };
const TAP_SPRING = { stiffness: 180, damping: 10 };
const SHADOW_MD = "0 4px 6px -1px rgba(0,0,0,0.1), 0 2px 4px -2px rgba(0,0,0,0.1)";
const SHADOW_LG = "0 10px 15px -3px rgba(0,0,0,0.1), 0 4px 6px -4px rgba(0,0,0,0.1)";

const tabOfPath = (pathname: string) =>
  pathname === "/" ? "home" : (TABS.find((t) => t.path && pathname.includes(t.path))?.id ?? "");

const indexOfTab = (tab: string) => TABS.findIndex(({ id }) => id === tab);

/** Floating glass pill navigation (port of the web `BottomNav` mobile bar). */
function BottomNav({ pathname, onCurrentOrdersPress, isOrdersOpen = false, hidden = false }: BottomNavProps) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const side = usePageSide(520, 8);
  const { activeOrdersCount } = useCurrentOrders();
  const isShown = useUIStore((s) => s.isBottomNavVisible);
  const isVisible = isShown && !hidden;
  const currentTab = tabOfPath(pathname);

  // Moves on the tap as well, before the drawer or the page has been rendered
  const [actives] = useState(
    () => new Map(TABS.map(({ id }) => [id, new Animated.Value(id === tabTarget.get() ? 1 : 0)])),
  );
  /** What the glass has behind it, see `BackdropBlur`. */
  const [page] = useState(() => new Animated.Value(indexOfTab(tabTarget.get())));
  const activate = useRef((id: string, isActive: boolean) => {
    const value = actives.get(id);
    if (value) Animated.timing(value, { ...TRANSITION, toValue: isActive ? 1 : 0 }).start();
  }).current;
  useEffect(() => activate("orders", isOrdersOpen), [activate, isOrdersOpen]);
  useEffect(() => {
    let shown = tabTarget.get();
    return tabTarget.subscribe((tab) => {
      activate(shown, false);
      activate(tab, true);
      Animated.timing(page, { toValue: indexOfTab(tab), duration: 0, useNativeDriver: true }).start();
      shown = tab;
    });
  }, [activate, page]);

  // Follows the store by itself: waiting for this component to render again made the bar leave long after the page
  const [hiddenBy] = useState(() => new Animated.Value(1));
  const [shownBy] = useState(() => new Animated.Value(0));
  useEffect(() => {
    const slide = (isUp: boolean) =>
      Animated.parallel([
        Animated.spring(hiddenBy, { ...BAR_SPRING, toValue: isUp ? 0 : 1 }),
        Animated.timing(shownBy, { ...TRANSITION, toValue: isUp ? 1 : 0 }),
      ]).start();
    let isUp = !hidden && useUIStore.getState().isBottomNavVisible;
    slide(isUp);
    return useUIStore.subscribe((ui) => {
      const next = !hidden && ui.isBottomNavVisible;
      if (next === isUp) return;
      isUp = next;
      slide(next);
    });
  }, [hidden, hiddenBy, shownBy]);

  const handlePress = (tab: Tab) => {
    if (!tab.path) {
      activate("orders", true);
      requestAnimationFrame(onCurrentOrdersPress);
      return;
    }
    if (tab.id === currentTab) return;
    playUiSound("tap");
    tabTarget.set(tab.id);
    const { path } = tab;
    requestAnimationFrame(() => router.navigate(path));
  };

  return (
    <View
      collapsable={false}
      className="absolute z-40"
      style={{ left: side, right: side, bottom: Math.max(insets.bottom, 8) }}
      pointerEvents={isVisible ? "box-none" : "none"}
    >
      <Animated.View
        style={{
          opacity: shownBy,
          transform: [{ translateY: hiddenBy.interpolate({ inputRange: [0, 1], outputRange: [0, BAR_REACH] }) }],
        }}
      >
        <GlassBar
          className="flex-row items-center justify-between px-2 py-3"
          page={page}
          fallbackColor={currentTab === "home" ? "rgba(28,26,24,0.8)" : undefined}
        >
          {TABS.map((tab) => (
            <NavButton
              key={tab.id}
              tab={tab}
              on={actives.get(tab.id)!}
              badge={tab.id === "orders" ? activeOrdersCount : 0}
              onPress={() => handlePress(tab)}
            />
          ))}
        </GlassBar>
      </Animated.View>
    </View>
  );
}

interface NavButtonProps {
  tab: Tab;
  /** 0 → 1 while it is the active one. */
  on: Animated.Value;
  badge: number;
  onPress: () => void;
}

function NavButton({ tab, on, badge, onPress }: NavButtonProps) {
  const { id, name, icon: Icon } = tab;
  const isHome = id === "home";
  // `active:scale-95` of the web comes on top of the tap spring, on the buttons that are not active
  const [press] = useState(() => new Animated.Value(0));
  const setPressed = (isPressed: boolean) =>
    Animated.timing(press, { ...TRANSITION, toValue: isPressed ? 1 : 0 }).start();

  const [motion] = useState(() => {
    const off = on.interpolate({ inputRange: [0, 1], outputRange: [1, 0] });
    const touched = Animated.multiply(press, off);
    return {
      active: { opacity: on },
      inactive: { opacity: off },
      touched: { opacity: touched },
      // Where the web ends up at this width: there the circle gets squeezed into an oval by the label below it. Here it
      // stays round, in the same place
      circle: {
        transform: [
          { translateY: isHome ? 0 : on.interpolate({ inputRange: [0, 1], outputRange: [0, -4.5] }) },
          { scale: isHome ? 1.1 : touched.interpolate({ inputRange: [0, 1], outputRange: [1, 0.95] }) },
        ],
      },
      icon: isHome ? null : { transform: [{ scale: on.interpolate({ inputRange: [0, 1], outputRange: [1, 1.1] }) }] },
      label: { transform: [{ translateY: on.interpolate({ inputRange: [0, 1], outputRange: [0, 1] }) }] },
    };
  });
  const { active, inactive, touched, circle, icon, label } = motion;
  const round = isHome ? styles.homeRound : styles.round;
  const size = isHome ? 28 : 24;

  return (
    <Pressable
      onPress={onPress}
      onPressIn={() => {
        setPressed(true);
      }}
      onPressOut={() => {
        setPressed(false);
      }}
      pressSpring={TAP_SPRING}
      accessibilityLabel={name}
      className="flex-1 h-[60px] items-center justify-center active:scale-[0.94]"
    >
      <Animated.View style={[isHome ? styles.homeCircle : styles.circle, circle]}>
        <Animated.View style={[round, isHome ? styles.homeIdle : styles.touched, isHome ? inactive : touched]} />
        <Animated.View style={[round, isHome ? styles.homeActive : styles.active, active]} />
        <Animated.View style={icon}>
          <Animated.View style={inactive}>
            <Icon size={size} strokeWidth={2.5} color="#9CA3AF" />
          </Animated.View>
          <Animated.View style={[StyleSheet.absoluteFill, active]}>
            <Icon size={size} strokeWidth={2.5} color="#FFFFFF" />
          </Animated.View>
          {badge > 0 && (
            <MotiView
              key={`orders-badge-${badge}`}
              from={{ scale: 0.6, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: "spring", stiffness: 300, damping: 15 }}
              className="absolute -top-2.5 -right-2.5 min-w-[17px] h-[17px] px-1 rounded-full bg-primary items-center justify-center border border-white/60"
              style={{ boxShadow: "0 1px 2px rgba(0,0,0,0.05)" }}
            >
              <Text className="text-[9px] leading-[11px] text-black font-black">{badge}</Text>
            </MotiView>
          )}
        </Animated.View>
      </Animated.View>
      {!isHome && (
        <Animated.View style={[styles.label, label]}>
          <Text className="text-[10px] font-bold text-gray-400">{name}</Text>
        </Animated.View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  circle: { width: 48, height: 48, alignItems: "center", justifyContent: "center" },
  homeCircle: { width: 56, height: 56, marginHorizontal: 12, alignItems: "center", justifyContent: "center" },
  // Exactly half of the size: with more than that the corners are cut off at an angle, and it is not a circle
  round: { ...StyleSheet.absoluteFillObject, borderRadius: 24 },
  homeRound: { ...StyleSheet.absoluteFillObject, borderRadius: 28 },
  active: { backgroundColor: "#000000", boxShadow: SHADOW_MD },
  touched: { backgroundColor: "rgba(229,231,235,0.5)" },
  homeActive: { backgroundColor: "#000000", boxShadow: SHADOW_LG },
  homeIdle: { backgroundColor: "rgba(255,255,255,0.2)", boxShadow: SHADOW_MD },
  label: { marginTop: -5 },
});

export default React.memo(BottomNav);
