import React, { useEffect } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import Animated, {
  Easing,
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { History, Heart, Home, MotiView, Pressable, Truck, User, type LucideIcon } from "@repo/ui";
import { GlassBar } from "@/components/ui/GlassBar";
import { useCurrentPathname } from "@/hooks/useCurrentPathname";
import { tabTarget } from "../tabTarget";
import { useCurrentOrders } from "@/features/orders/hooks/useCurrentOrders";
import { useUIStore } from "@/store/uiStore";

interface BottomNavProps {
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
const TRANSITION = { duration: 300, easing: Easing.bezier(0.4, 0, 0.2, 1) };
const TAP_SPRING = { stiffness: 180, damping: 10 };
const SHADOW_MD = "0 4px 6px -1px rgba(0,0,0,0.1), 0 2px 4px -2px rgba(0,0,0,0.1)";
const SHADOW_LG = "0 10px 15px -3px rgba(0,0,0,0.1), 0 4px 6px -4px rgba(0,0,0,0.1)";

const tabOfPath = (pathname: string) =>
  pathname === "/" ? "home" : (TABS.find((t) => t.path && pathname.includes(t.path))?.id ?? "");

/** Floating glass pill navigation (port of the web `BottomNav` mobile bar). */
function BottomNav({ onCurrentOrdersPress, isOrdersOpen = false, hidden = false }: BottomNavProps) {
  const pathname = useCurrentPathname();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { activeOrdersCount } = useCurrentOrders();
  const isShown = useUIStore((s) => s.isBottomNavVisible);
  const isVisible = isShown && !hidden;
  const currentTab = tabOfPath(pathname);

  // Set on the tap as well, before the drawer has been rendered
  const isOrdersOn = useSharedValue(isOrdersOpen);
  useEffect(() => {
    isOrdersOn.value = isOrdersOpen;
  }, [isOrdersOpen, isOrdersOn]);

  const handlePress = (tab: Tab) => {
    if (!tab.path) {
      isOrdersOn.value = true;
      requestAnimationFrame(onCurrentOrdersPress);
      return;
    }
    if (tab.id === currentTab) return;
    tabTarget.value = tab.id;
    const { path } = tab;
    requestAnimationFrame(() => router.navigate(path));
  };

  return (
    <View
      className="absolute left-2 right-2 z-40"
      style={{ bottom: Math.max(insets.bottom, 8) }}
      pointerEvents={isVisible ? "box-none" : "none"}
    >
      <MotiView
        from={{ translateY: 100, opacity: 0 }}
        animate={{ translateY: isVisible ? 0 : 200, opacity: isVisible ? 1 : 0 }}
        transition={{ type: "spring", damping: 20, opacity: { type: "timing", duration: 300 } }}
      >
        <GlassBar
          className="flex-row items-center justify-between px-2 py-3"
          fallbackColor={currentTab === "home" ? "rgba(28,26,24,0.8)" : undefined}
        >
          {TABS.map((tab) => (
            <NavButton
              key={tab.id}
              tab={tab}
              isOrdersOn={isOrdersOn}
              badge={tab.id === "orders" ? activeOrdersCount : 0}
              onPress={() => handlePress(tab)}
            />
          ))}
        </GlassBar>
      </MotiView>
    </View>
  );
}

interface NavButtonProps {
  tab: Tab;
  isOrdersOn: SharedValue<boolean>;
  badge: number;
  onPress: () => void;
}

function NavButton({ tab, isOrdersOn, badge, onPress }: NavButtonProps) {
  const { id, name, icon: Icon } = tab;
  const isHome = id === "home";
  const isPressed = useSharedValue(false);
  const on = useDerivedValue(() =>
    withTiming((id === "orders" ? isOrdersOn.value : tabTarget.value === id) ? 1 : 0, TRANSITION),
  );
  const press = useDerivedValue(() => withTiming(isPressed.value ? 1 : 0, TRANSITION));

  // The label has 9px more room below an active icon; the row stays centred, so each moves by half of that
  const circle = useAnimatedStyle(() => ({
    transform: [
      { translateY: isHome ? 0 : -4.5 * on.value },
      { scale: isHome ? 1.1 : 1 + 0.1 * on.value - 0.05 * press.value * (1 - on.value) },
    ],
  }));
  const label = useAnimatedStyle(() => ({ transform: [{ translateY: 4.5 * on.value }] }));
  const active = useAnimatedStyle(() => ({ opacity: on.value }));
  const inactive = useAnimatedStyle(() => ({ opacity: 1 - on.value }));
  const touched = useAnimatedStyle(() => ({ opacity: press.value * (1 - on.value) }));
  const size = isHome ? 28 : 24;

  return (
    <Pressable
      onPress={onPress}
      onPressIn={() => {
        isPressed.value = true;
      }}
      onPressOut={() => {
        isPressed.value = false;
      }}
      pressSpring={TAP_SPRING}
      accessibilityLabel={name}
      className="flex-1 h-[60px] items-center justify-center active:scale-[0.94]"
    >
      <Animated.View style={[isHome ? styles.homeCircle : styles.circle, circle]}>
        <Animated.View style={[styles.fill, isHome ? styles.homeIdle : styles.touched, isHome ? inactive : touched]} />
        <Animated.View style={[styles.fill, isHome ? styles.homeActive : styles.active, active]} />
        <View>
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
        </View>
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
  fill: { ...StyleSheet.absoluteFillObject, borderRadius: 28 },
  active: { backgroundColor: "#000000", boxShadow: SHADOW_MD },
  touched: { backgroundColor: "rgba(229,231,235,0.5)" },
  homeActive: { backgroundColor: "#000000", boxShadow: SHADOW_LG },
  homeIdle: { backgroundColor: "rgba(255,255,255,0.2)", boxShadow: SHADOW_MD },
  label: { marginTop: -5 },
});

export default React.memo(BottomNav);
