import React, { useEffect, useRef, useState } from "react";
import { Animated, Easing, ScrollView, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { GlassBar, tabTarget } from "@repo/app-ui";
import { Pressable, playUiSound } from "@repo/ui";
import { useUIStore } from "@/store/uiStore";
import { openTab } from "./openTab";
import { FIRST_TAB, TABS, type AdminTab } from "./tabs";

/** Tailwind `transition-all duration-300` */
const TRANSITION = { duration: 300, easing: Easing.bezier(0.4, 0, 0.2, 1), useNativeDriver: true };
/** Out of sight, with the shadow above it. */
const BAR_REACH = 130;
const BAR_SPRING = { stiffness: 100, damping: 20, mass: 1, overshootClamping: true, useNativeDriver: true };
const TAP_SPRING = { stiffness: 180, damping: 10 };
const SHADOW = "0 4px 6px -1px rgba(0,0,0,0.1), 0 2px 4px -2px rgba(0,0,0,0.1)";
const SIDE = 8;
/** Not a whole number: the tab cut off at the edge says that there are more. */
const TABS_IN_VIEW = 5.4;

const indexOf = (tab: string) => TABS.findIndex(({ id }) => id === tab);

/** Floating glass bar with all the pages of the menu. It scrolls sideways, and keeps the open page in its middle. */
export function AdminBottomNav() {
  const bottom = Math.max(useSafeAreaInsets().bottom, 8);
  const barWidth = useWindowDimensions().width - 2 * SIDE;
  const tabWidth = barWidth / TABS_IN_VIEW;
  const isVisible = useUIStore((s) => s.isNavVisible);
  const scroller = useRef<ScrollView>(null);

  // Moves on the tap itself, before the page has been rendered
  const [actives] = useState(
    () =>
      new Map<string, Animated.Value>(TABS.map(({ id }) => [id, new Animated.Value(id === tabTarget.get() ? 1 : 0)])),
  );
  /** What the glass has behind it, see `BackdropBlur`. */
  const [page] = useState(() => new Animated.Value(indexOf(tabTarget.get())));
  useEffect(() => {
    let shown = "";
    const show = (tab: string) => {
      if (tab === shown) return;
      const turn = (id: string, toValue: number) => {
        const value = actives.get(id);
        if (value) Animated.timing(value, { ...TRANSITION, toValue }).start();
      };
      turn(shown, 0);
      turn(tab, 1);
      Animated.timing(page, { toValue: indexOf(tab), duration: 0, useNativeDriver: true }).start();
      scroller.current?.scrollTo({ x: (indexOf(tab) + 0.5) * tabWidth - barWidth / 2, animated: true });
      shown = tab;
    };
    show(tabTarget.get());
    return tabTarget.subscribe(show);
  }, [actives, barWidth, page, tabWidth]);

  // Follows the store by itself, without waiting for a render
  const [hiddenBy] = useState(() => new Animated.Value(1));
  useEffect(() => {
    const slide = (isUp: boolean) => Animated.spring(hiddenBy, { ...BAR_SPRING, toValue: isUp ? 0 : 1 }).start();
    // After signing in again it is still as the last page left it
    useUIStore.getState().setNavVisible(true);
    let isUp = true;
    slide(isUp);
    return useUIStore.subscribe(({ isNavVisible }) => {
      if (isNavVisible === isUp) return;
      isUp = isNavVisible;
      slide(isUp);
    });
  }, [hiddenBy]);

  return (
    <View
      collapsable={false}
      className="absolute z-40"
      style={{ left: SIDE, right: SIDE, bottom }}
      pointerEvents={isVisible ? "box-none" : "none"}
    >
      <Animated.View
        style={{
          transform: [
            { translateY: hiddenBy.interpolate({ inputRange: [0, 1], outputRange: [0, BAR_REACH + bottom] }) },
          ],
        }}
      >
        <GlassBar page={page}>
          <View className="overflow-hidden rounded-[32px]">
            <ScrollView
              ref={scroller}
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.tabs}
              accessibilityRole="tablist"
            >
              {TABS.map((tab) => (
                <NavButton key={tab.id} tab={tab} on={actives.get(tab.id)!} width={tabWidth} />
              ))}
            </ScrollView>
          </View>
        </GlassBar>
      </Animated.View>
    </View>
  );
}

interface NavButtonProps {
  tab: AdminTab & { id: (typeof TABS)[number]["id"] };
  /** 0 → 1 while it is the open one. */
  on: Animated.Value;
  width: number;
}

const NavButton = React.memo(function NavButton({ tab: { id, name, icon: Icon }, on, width }: NavButtonProps) {
  const isFirst = id === FIRST_TAB;
  const [motion] = useState(() => ({
    active: { opacity: on },
    inactive: { opacity: on.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }) },
    circle: {
      transform: [{ translateY: isFirst ? 0 : on.interpolate({ inputRange: [0, 1], outputRange: [0, -4.5] }) }],
    },
    icon: { transform: [{ scale: on.interpolate({ inputRange: [0, 1], outputRange: [1, 1.1] }) }] },
  }));
  const size = isFirst ? 28 : 24;

  return (
    <Pressable
      onPress={() => {
        if (tabTarget.get() !== id) playUiSound("tap");
        openTab(id);
      }}
      pressSpring={TAP_SPRING}
      accessibilityRole="tab"
      accessibilityLabel={name}
      className="h-[60px] items-center justify-center active:scale-[0.94]"
      style={{ width }}
    >
      <Animated.View style={[isFirst ? styles.firstCircle : styles.circle, motion.circle]}>
        {isFirst ? <Animated.View style={[styles.firstRound, styles.idle, motion.inactive]} /> : null}
        <Animated.View style={[isFirst ? styles.firstRound : styles.round, styles.active, motion.active]} />
        <Animated.View style={motion.icon}>
          <Animated.View style={motion.inactive}>
            <Icon size={size} strokeWidth={2.5} color="#9CA3AF" />
          </Animated.View>
          <Animated.View style={[StyleSheet.absoluteFill, motion.active]}>
            <Icon size={size} strokeWidth={2.5} color="#FFFFFF" />
          </Animated.View>
        </Animated.View>
      </Animated.View>
      {isFirst ? null : (
        <View style={styles.label}>
          <Animated.View style={motion.inactive}>
            <Text numberOfLines={1} className="text-center text-[10px] font-bold text-gray-400">
              {name}
            </Text>
          </Animated.View>
          <Animated.View style={[StyleSheet.absoluteFill, motion.active]}>
            <Text numberOfLines={1} className="text-center text-[10px] font-bold text-black">
              {name}
            </Text>
          </Animated.View>
        </View>
      )}
    </Pressable>
  );
});

const styles = StyleSheet.create({
  tabs: { paddingVertical: 12 },
  circle: { width: 48, height: 48, alignItems: "center", justifyContent: "center" },
  firstCircle: { width: 56, height: 56, alignItems: "center", justifyContent: "center" },
  // Wider than high, as in the bar of the store app on the web: round ends, not a circle
  round: { position: "absolute", left: -2.5, top: 1.5, width: 53, height: 45, borderRadius: 22.5 },
  firstRound: { position: "absolute", left: -2, top: 2, width: 60, height: 52, borderRadius: 26 },
  active: { backgroundColor: "#000000", boxShadow: SHADOW },
  idle: { backgroundColor: "rgba(255,255,255,0.35)", boxShadow: SHADOW },
  label: { marginTop: -5 },
});
