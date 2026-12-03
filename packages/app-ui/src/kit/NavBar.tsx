import React, { useCallback, useEffect, useRef, useState } from "react";
import { Animated, Easing, ScrollView, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { GlassBar, RAIL_SPACE, tabTarget, useIsTablet } from "..";
import { Pressable, playUiSound, type LucideIcon } from "@repo/ui";
import { isBarUp, useNavStore } from "./navStore";

export interface NavTab {
  /** The page it opens. */
  id: string;
  /** Under its icon. */
  name: string;
  icon: LucideIcon;
}

/** Tailwind `transition-all duration-300` */
const TRANSITION = { duration: 300, easing: Easing.bezier(0.4, 0, 0.2, 1), useNativeDriver: true };
/** Out of sight, with the shadow above it. */
const BAR_REACH = 130;
const BAR_SPRING = { stiffness: 100, damping: 20, mass: 1, overshootClamping: true, useNativeDriver: true };
const TAP_SPRING = { stiffness: 180, damping: 10 };
const SHADOW = "0 4px 6px -1px rgba(0,0,0,0.1), 0 2px 4px -2px rgba(0,0,0,0.1)";
const SIDE = 8;
/** Between the ends of the bar and its tabs, or the large round one would touch the edge. */
const INSET = 10;
/** Not a whole number: the tab cut off at the edge says that there are more. */
const TABS_IN_VIEW = 5.4;
/** On a tablet: its width, and the height of one tab. */
const RAIL = 80;
const RAIL_TAB = 72;

interface NavBarProps {
  tabs: readonly NavTab[];
  /** The larger one without a name; the first when left out. */
  mainId?: string;
  onOpen: (id: string) => void;
}

/** The menu: along the bottom edge of a phone, and as on the web at the left of a tablet. */
export function NavBar(props: NavBarProps) {
  return useIsTablet() ? <NavRail {...props} /> : <BottomBar {...props} />;
}

/** Which tab is lit, 0 → 1 for each. It moves on the tap itself, before the page has been rendered. */
function useLitTabs(tabs: readonly NavTab[], onShow: (index: number) => void) {
  const indexOf = useCallback((tab: string) => tabs.findIndex(({ id }) => id === tab), [tabs]);
  const report = useRef(onShow);
  report.current = onShow;
  const [actives] = useState(
    () =>
      new Map<string, Animated.Value>(tabs.map(({ id }) => [id, new Animated.Value(id === tabTarget.get() ? 1 : 0)])),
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
      // The page may have changed before this began to listen
      for (const id of shown ? [shown] : actives.keys()) if (id !== tab) turn(id, 0);
      turn(tab, 1);
      Animated.timing(page, { toValue: indexOf(tab), duration: 0, useNativeDriver: true }).start();
      report.current(indexOf(tab));
      shown = tab;
    };
    show(tabTarget.get());
    return tabTarget.subscribe(show);
  }, [actives, indexOf, page]);
  return { actives, page, indexOf };
}

/** 0 while the menu is there, 1 when it is out. Follows the store by itself, without waiting for a render. */
function useHiddenBy(isThere: typeof isBarUp) {
  const [hiddenBy] = useState(() => new Animated.Value(1));
  useEffect(() => {
    const slide = (isUp: boolean) => Animated.spring(hiddenBy, { ...BAR_SPRING, toValue: isUp ? 0 : 1 }).start();
    // After signing in again it is still as the last page left it
    useNavStore.getState().setNavVisible(true);
    useNavStore.getState().setCovered(false);
    let isUp = isThere(useNavStore.getState());
    slide(isUp);
    return useNavStore.subscribe((state) => {
      const shouldBeUp = isThere(state);
      if (shouldBeUp === isUp) return;
      isUp = shouldBeUp;
      slide(isUp);
    });
  }, [hiddenBy, isThere]);
  return hiddenBy;
}

/** Floating glass bar with all the pages of the menu. It scrolls sideways, and keeps the open page in its middle. */
function BottomBar({ tabs, mainId = tabs[0]?.id, onOpen }: NavBarProps) {
  const bottom = Math.max(useSafeAreaInsets().bottom, 8);
  const barWidth = useWindowDimensions().width - 2 * SIDE;
  const tabWidth = (barWidth - 2 * INSET) / Math.min(TABS_IN_VIEW, tabs.length);
  const isVisible = useNavStore(isBarUp);
  const scroller = useRef<ScrollView>(null);
  const toMiddle = (index: number) =>
    scroller.current?.scrollTo({ x: INSET + (index + 0.5) * tabWidth - barWidth / 2, animated: true });
  const { actives, page } = useLitTabs(tabs, toMiddle);
  const hiddenBy = useHiddenBy(isBarUp);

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
              {tabs.map((tab) => (
                <NavButton
                  key={tab.id}
                  tab={tab}
                  isMain={tab.id === mainId}
                  on={actives.get(tab.id)!}
                  width={tabWidth}
                  onOpen={onOpen}
                />
              ))}
            </ScrollView>
          </View>
        </GlassBar>
      </Animated.View>
    </View>
  );
}

/** A page may cover the others, but not the menu next to them. */
const isRailThere: typeof isBarUp = ({ isNavHeld }) => !isNavHeld;

function NavRail({ tabs, mainId = tabs[0]?.id, onOpen }: NavBarProps) {
  const insets = useSafeAreaInsets();
  const isVisible = useNavStore(isRailThere);
  const scroller = useRef<ScrollView>(null);
  const height = useRef(0);
  const { actives, page, indexOf } = useLitTabs(tabs, (index) => toMiddle(index));
  const toMiddle = (index: number, animated = true) =>
    scroller.current?.scrollTo({ y: INSET + (index + 0.5) * RAIL_TAB - height.current / 2, animated });
  const hiddenBy = useHiddenBy(isRailThere);
  return (
    <View
      collapsable={false}
      className="absolute left-0 z-40 items-center justify-center"
      style={{ width: RAIL_SPACE, top: insets.top + 12, bottom: insets.bottom + 12 }}
      pointerEvents={isVisible ? "box-none" : "none"}
    >
      <Animated.View
        style={[
          styles.rail,
          { transform: [{ translateX: hiddenBy.interpolate({ inputRange: [0, 1], outputRange: [0, -BAR_REACH] }) }] },
        ]}
      >
        <GlassBar page={page} className="shrink">
          <View className="shrink overflow-hidden rounded-[32px]">
            <ScrollView
              ref={scroller}
              onLayout={(e) => {
                height.current = e.nativeEvent.layout.height;
                toMiddle(indexOf(tabTarget.get()), false);
              }}
              showsVerticalScrollIndicator={false}
              style={styles.railList}
              contentContainerStyle={styles.railTabs}
              accessibilityRole="tablist"
            >
              {tabs.map((tab) => (
                <View key={tab.id} style={styles.railTab}>
                  <NavButton
                    tab={tab}
                    isMain={tab.id === mainId}
                    on={actives.get(tab.id)!}
                    width={RAIL - 2}
                    onOpen={onOpen}
                  />
                </View>
              ))}
            </ScrollView>
          </View>
        </GlassBar>
      </Animated.View>
    </View>
  );
}

interface NavButtonProps {
  tab: NavTab;
  /** Larger, and without its name. */
  isMain: boolean;
  /** 0 → 1 while it is the open one. */
  on: Animated.Value;
  width: number;
  onOpen: (id: string) => void;
}

const NavButton = React.memo(function NavButton({
  tab: { id, name, icon: Icon },
  isMain,
  on,
  width,
  onOpen,
}: NavButtonProps) {
  const [motion] = useState(() => ({
    active: { opacity: on },
    inactive: { opacity: on.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }) },
    circle: {
      transform: [{ translateY: isMain ? 0 : on.interpolate({ inputRange: [0, 1], outputRange: [0, -4.5] }) }],
    },
    icon: { transform: [{ scale: on.interpolate({ inputRange: [0, 1], outputRange: [1, 1.1] }) }] },
  }));
  const size = isMain ? 28 : 24;

  return (
    <Pressable
      onPress={() => {
        if (tabTarget.get() !== id) playUiSound("tap");
        onOpen(id);
      }}
      pressSpring={TAP_SPRING}
      accessibilityRole="tab"
      accessibilityLabel={name}
      className="h-[60px] items-center justify-center active:scale-[0.94]"
      style={{ width }}
    >
      <Animated.View style={[isMain ? styles.mainCircle : styles.circle, motion.circle]}>
        {isMain ? <Animated.View style={[styles.mainRound, styles.idle, motion.inactive]} /> : null}
        <Animated.View style={[isMain ? styles.mainRound : styles.round, styles.active, motion.active]} />
        <Animated.View style={motion.icon}>
          <Animated.View style={motion.inactive}>
            <Icon size={size} strokeWidth={2.5} color="#9CA3AF" />
          </Animated.View>
          <Animated.View style={[StyleSheet.absoluteFill, motion.active]}>
            <Icon size={size} strokeWidth={2.5} color="#FFFFFF" />
          </Animated.View>
        </Animated.View>
      </Animated.View>
      {isMain ? null : (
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
  tabs: { paddingVertical: 12, paddingHorizontal: INSET },
  rail: { width: RAIL, maxHeight: "100%", marginLeft: SIDE },
  railList: { flexGrow: 0, flexShrink: 1 },
  railTabs: { paddingVertical: INSET },
  railTab: { height: RAIL_TAB, justifyContent: "center" },
  circle: { width: 48, height: 48, alignItems: "center", justifyContent: "center" },
  mainCircle: { width: 56, height: 56, alignItems: "center", justifyContent: "center" },
  // Wider than high, as in the bar of the store app on the web: round ends, not a circle
  round: { position: "absolute", left: -2.5, top: 1.5, width: 53, height: 45, borderRadius: 22.5 },
  // The large one is a full circle, in every app
  mainRound: { position: "absolute", left: -2, top: -2, width: 60, height: 60, borderRadius: 30 },
  active: { backgroundColor: "#000000", boxShadow: SHADOW },
  idle: { backgroundColor: "rgba(255,255,255,0.35)", boxShadow: SHADOW },
  label: { marginTop: -5 },
});
