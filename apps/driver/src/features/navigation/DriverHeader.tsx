import React, { useEffect, useState } from "react";
import { Animated, StyleSheet, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useQuery } from "@tanstack/react-query";
import { orderApi } from "@repo/api";
import { BackdropBlur, RAIL_SPACE, useIsTablet, useSide, useTabShown } from "@repo/app-ui";
import { useUnreadMessageCount } from "@repo/app-ui/chat";
import { useCurrentTab, useNavStore, vnd } from "@repo/app-ui/kit";
import { useAuthStore } from "@repo/store";
import { BellRing, Pressable } from "@repo/ui";
import { useHomeStore } from "@/features/home/homeStore";
import { useInbox } from "@/features/inbox/useInbox";
import type { TabId } from "./tabs";

/** Below the status bar. */
export const HEADER_HEIGHT = 68;
const SPRING = { damping: 25, stiffness: 180, mass: 0.8, overshootClamping: true, useNativeDriver: true };

function useTotalIncome() {
  const id = useAuthStore((s) => s.user?.id);
  const { data } = useQuery({
    queryKey: ["driver-earnings", id],
    queryFn: async () => (await orderApi.getDriverTotalEarnings(Number(id))).data?.totalEarnings ?? null,
    enabled: !!id,
    staleTime: 10_000,
    refetchInterval: 30_000,
    meta: { skipGlobalError: true },
  });
  return typeof data === "number" ? vnd(data) : "—";
}

/** Over the map: a sheet of glass, which leaves while the order is pulled up. */
export function DriverHeader() {
  const isHome = useCurrentTab() === "home";
  const isPanelOpen = useHomeStore((s) => s.isPanelOpen);
  const onHome = useTabShown("home");
  // An order sends the menu away, and what stood next to it takes its place
  const isTablet = useIsTablet();
  const hasRail = useNavStore((s) => !s.isNavHeld) && isTablet;
  const { top } = useSafeAreaInsets();
  // On a tablet it hangs from nothing: a bar of its own, as the menu is
  const place = isTablet ? { top: top + 8, left: hasRail ? RAIL_SPACE + 12 : 12, right: 12 } : null;
  return (
    <Animated.View
      pointerEvents={isHome ? "box-none" : "none"}
      importantForAccessibility={isHome ? "auto" : "no-hide-descendants"}
      style={[styles.header, styles.overMap, { opacity: onHome }, place]}
    >
      <Bar isAway={isPanelOpen} isFloating={isTablet}>
        <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.glass, isTablet && styles.round]}>
          <View style={[StyleSheet.absoluteFill, styles.glassFace, isTablet && styles.round]}>
            <BackdropBlur radius={24} fallbackColor="rgba(247,247,247,0.96)" />
            <View className="absolute inset-0 bg-[#F7F7F7]/70" />
          </View>
        </View>
      </Bar>
    </Animated.View>
  );
}

/**
 * The same on top of a page that scrolls. It is a part of the page: so it comes and goes in the same frame, and what
 * slides over the page covers it at its own speed.
 */
export function PageTop({ tab }: { tab: TabId }) {
  const isCurrent = useCurrentTab() === tab;
  const isNavVisible = useNavStore((s) => s.isNavVisible);
  const height = useSafeAreaInsets().top + HEADER_HEIGHT;
  return (
    <View pointerEvents="box-none" style={styles.header}>
      {/* Back in its place as soon as the page is left */}
      <Bar isAway={isCurrent && !isNavVisible}>
        <LinearGradient
          pointerEvents="none"
          colors={["#F7F7F7", "#F7F7F7", "rgba(247,247,247,0)"]}
          locations={[0, 0.8, 1]}
          style={[styles.fade, { height: height + 12 }]}
        />
      </Bar>
    </View>
  );
}

interface BarProps {
  isAway: boolean;
  /** Already below the status bar. */
  isFloating?: boolean;
  /** What lies behind it. */
  children: React.ReactNode;
}

/** Name of the app, messages and income. */
function Bar({ isAway, isFloating = false, children }: BarProps) {
  const insets = useSafeAreaInsets();
  // In line with the page below it
  const side = Math.max(useSide(), 16);
  const top = isFloating ? 0 : insets.top;
  const height = top + HEADER_HEIGHT;
  const [away] = useState(() => new Animated.Value(0));
  useEffect(() => {
    Animated.spring(away, { ...SPRING, toValue: isAway ? 1 : 0 }).start();
  }, [away, isAway]);
  const income = useTotalIncome();
  const unread = useInbox().unread + useUnreadMessageCount();

  return (
    <Animated.View
      pointerEvents={isAway ? "none" : "box-none"}
      style={{
        height,
        transform: [
          { translateY: away.interpolate({ inputRange: [0, 1], outputRange: [0, -insets.top - HEADER_HEIGHT - 40] }) },
        ],
      }}
    >
      {children}
      <View
        className="flex-1 flex-row items-center justify-between"
        style={{ marginTop: top, paddingHorizontal: isFloating ? 16 : side }}
      >
        <View className="flex-row items-center gap-3">
          <Pressable
            onPress={() => router.push("/messages")}
            accessibilityRole="button"
            accessibilityLabel={unread > 0 ? `Messages, ${unread} unread` : "Messages"}
            className="h-10 w-10 items-center justify-center rounded-2xl border border-gray-200 bg-gray-100 active:scale-95"
          >
            <BellRing size={20} strokeWidth={2.3} color="#111827" />
            {unread > 0 ? (
              <View className="absolute -left-[5px] -top-[5px] h-[18px] min-w-[18px] items-center justify-center rounded-full border border-white bg-primary px-1">
                <Text className="text-[10px] font-black text-black">{unread > 99 ? "99+" : unread}</Text>
              </View>
            ) : null}
          </Pressable>
          <Text className="font-anton text-2xl font-black tracking-tight text-gray-900">
            my.<Text className="text-gray-700">Eatzy</Text>
          </Text>
        </View>
        <View className="items-end">
          <Text className="text-[9px] font-bold uppercase tracking-[1.5px] text-gray-400">Total income</Text>
          <Text className="font-anton text-lg font-bold leading-[26px] text-[#1A1A1A]">{income}</Text>
        </View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  header: { position: "absolute", top: 0, left: 0, right: 0 },
  overMap: { zIndex: 40 },
  glass: { borderBottomLeftRadius: 32, borderBottomRightRadius: 32, boxShadow: "0 10px 40px rgba(0,0,0,0.09)" },
  round: { borderRadius: 32 },
  glassFace: { borderBottomLeftRadius: 32, borderBottomRightRadius: 32, overflow: "hidden" },
  fade: { position: "absolute", top: 0, left: 0, right: 0 },
});
