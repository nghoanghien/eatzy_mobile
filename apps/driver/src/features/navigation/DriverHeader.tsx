import React, { useEffect, useState } from "react";
import { Animated, StyleSheet, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useQuery } from "@tanstack/react-query";
import { orderApi } from "@repo/api";
import { BackdropBlur, useTabShown } from "@repo/app-ui";
import { useUnreadMessageCount } from "@repo/app-ui/chat";
import { useCurrentTab, useNavStore, vnd } from "@repo/app-ui/kit";
import { useAuthStore } from "@repo/store";
import { BellRing, Pressable } from "@repo/ui";
import { useHomeStore } from "@/features/home/homeStore";
import { useInbox, useInboxStore } from "@/features/inbox/useInbox";

/** Below the status bar. */
export const HEADER_HEIGHT = 68;
const SPRING = { damping: 25, stiffness: 120, mass: 1, useNativeDriver: true };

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

/** Over the map a sheet of glass, over the pages that scroll a fade. Both pages with a header of their own have none. */
export function DriverHeader() {
  const insets = useSafeAreaInsets();
  const tab = useCurrentTab();
  const isPanelOpen = useHomeStore((s) => s.isPanelOpen);
  const isNavVisible = useNavStore((s) => s.isNavVisible);
  const isAway = tab === "home" ? isPanelOpen : !isNavVisible;

  const onHome = useTabShown("home");
  const onSettings = useTabShown("settings");
  const onProfile = useTabShown("profile");
  const [styles_] = useState(() => {
    const onPage = Animated.add(onSettings, onProfile);
    return { onPage, shown: Animated.add(onHome, onPage) };
  });
  const [away] = useState(() => new Animated.Value(isAway ? 1 : 0));
  useEffect(() => {
    Animated.spring(away, { ...SPRING, toValue: isAway ? 1 : 0 }).start();
  }, [away, isAway]);

  const income = useTotalIncome();
  const unread = useInbox().unread + useUnreadMessageCount();
  const height = insets.top + HEADER_HEIGHT;
  const canTouch = !isAway && (tab === "home" || tab === "settings" || tab === "profile");

  return (
    <Animated.View
      pointerEvents={canTouch ? "box-none" : "none"}
      importantForAccessibility={canTouch ? "auto" : "no-hide-descendants"}
      style={[
        styles.header,
        {
          height,
          opacity: styles_.shown,
          transform: [{ translateY: away.interpolate({ inputRange: [0, 1], outputRange: [0, -height - 40] }) }],
        },
      ]}
    >
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.glass, { opacity: onHome }]}>
        <View style={[StyleSheet.absoluteFill, styles.glassFace]}>
          <BackdropBlur radius={24} fallbackColor="rgba(247,247,247,0.96)" />
          <View className="absolute inset-0 bg-[#F7F7F7]/70" />
        </View>
      </Animated.View>
      <Animated.View pointerEvents="none" style={[styles.fade, { height: height + 12, opacity: styles_.onPage }]}>
        <LinearGradient
          colors={["#F7F7F7", "#F7F7F7", "rgba(247,247,247,0)"]}
          locations={[0, 0.8, 1]}
          style={StyleSheet.absoluteFill}
        />
      </Animated.View>

      <View className="flex-1 flex-row items-center justify-between px-4" style={{ marginTop: insets.top }}>
        <View className="flex-row items-center gap-3">
          <Pressable
            onPress={() => useInboxStore.setState({ isOpen: true })}
            accessibilityRole="button"
            accessibilityLabel={unread > 0 ? `Notifications, ${unread} unread` : "Notifications"}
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
  header: { position: "absolute", top: 0, left: 0, right: 0, zIndex: 40 },
  glass: { borderBottomLeftRadius: 32, borderBottomRightRadius: 32, boxShadow: "0 10px 40px rgba(0,0,0,0.09)" },
  glassFace: { borderBottomLeftRadius: 32, borderBottomRightRadius: 32, overflow: "hidden" },
  fade: { position: "absolute", top: 0, left: 0, right: 0 },
});
