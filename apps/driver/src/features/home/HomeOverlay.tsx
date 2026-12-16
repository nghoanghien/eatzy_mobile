import React from "react";
import { Animated, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { BackdropBlur, LoopView, RAIL_SPACE, useIsTablet, useTabShown } from "@repo/app-ui";
import { useCurrentTab } from "@repo/app-ui/kit";
import { LocateFixed, MotiView, Pressable, Search } from "@repo/ui";
import { ConnectToggle } from "@/features/online/ConnectToggle";
import { locateAgain } from "@/features/online/driverPosition";
import { useDriverStatus } from "@/features/online/useDriverStatus";
import { OrderPanel } from "@/features/orders/OrderPanel";
import { useLiveOrders } from "@/features/orders/useLiveOrders";
import { home } from "./homeStore";

/** Above the bar at the bottom. */
const ABOVE_NAV = 108;
/** On a tablet: what floats over the map, at the bottom of it. */
const CARD_WIDTH = 420;

/** What floats over the map: offline, looking for orders, or with the order that is being delivered. */
export function HomeOverlay() {
  const insets = useSafeAreaInsets();
  const isTablet = useIsTablet();
  const shown = useTabShown("home");
  const isHome = useCurrentTab() === "home";
  const { isOnline, isChecking, isSwitching, toggle } = useDriverStatus();
  const { active } = useLiveOrders();

  const buttons = (
    <View className={`flex-row items-center ${isTablet && !active ? "justify-center gap-4" : "justify-between"}`}>
      <ConnectToggle isOnline={isOnline} isBusy={isChecking || isSwitching} onToggle={toggle} />
      <LocateButton />
    </View>
  );

  return (
    <Animated.View
      style={[StyleSheet.absoluteFill, styles.overlay, { opacity: shown }]}
      pointerEvents={isHome ? "box-none" : "none"}
      importantForAccessibility={isHome ? "auto" : "no-hide-descendants"}
    >
      {active ? (
        <OrderPanel key={active.id} order={active} buttons={buttons} />
      ) : (
        <View
          pointerEvents="box-none"
          className={`absolute gap-3 ${isTablet ? "items-center" : ""}`}
          style={
            isTablet
              ? { left: RAIL_SPACE, right: 0, bottom: insets.bottom + 24 }
              : { left: 16, right: 16, bottom: insets.bottom + ABOVE_NAV }
          }
        >
          {buttons}
          {isOnline ? (
            <View style={isTablet ? { width: CARD_WIDTH } : undefined}>
              <SearchingCard />
            </View>
          ) : null}
        </View>
      )}
    </Animated.View>
  );
}

function LocateButton() {
  return (
    <Pressable
      onPress={() => {
        home.recenter();
        void locateAgain();
      }}
      accessibilityRole="button"
      accessibilityLabel="Find my location"
      className="h-14 w-14 items-center justify-center active:scale-95"
      style={styles.round}
    >
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.roundFace]}>
        <BackdropBlur radius={24} fallbackColor="rgba(247,247,247,0.92)" />
        <View className="absolute inset-0 rounded-full border border-white/40 bg-white/20" />
      </View>
      <LocateFixed size={28} color="#000000" strokeWidth={2.5} />
    </Pressable>
  );
}

function SearchingCard() {
  return (
    <MotiView
      from={{ opacity: 0, translateY: 30, scale: 0.95 }}
      animate={{ opacity: 1, translateY: 0, scale: 1 }}
      transition={{ type: "spring", damping: 25, stiffness: 200 }}
      className="flex-row items-center gap-4 p-4"
      style={styles.card}
    >
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.cardFace]}>
        <BackdropBlur radius={24} fallbackColor="rgba(247,247,247,0.92)" />
        <View className="absolute inset-0 rounded-[28px] border border-white/40 bg-white/20" />
      </View>
      <View className="h-8 w-8 items-center justify-center">
        <Search size={24} color="#000000" strokeWidth={2.8} />
      </View>
      <Text className="flex-1 text-base font-bold tracking-tight text-black">Searching for orders…</Text>
      <View className="h-3 w-3">
        <LoopView
          from={{ scale: 1, opacity: 0.75 }}
          to={{ scale: 2, opacity: 0 }}
          duration={1000}
          style={StyleSheet.absoluteFill}
        >
          <View className="h-3 w-3 rounded-full bg-lime-400" />
        </LoopView>
        <View className="h-3 w-3 rounded-full bg-lime-500" />
      </View>
    </MotiView>
  );
}

const styles = StyleSheet.create({
  overlay: { zIndex: 45 },
  round: { borderRadius: 28, boxShadow: "0 8px 32px rgba(0,0,0,0.12)" },
  roundFace: { borderRadius: 28, overflow: "hidden" },
  card: { borderRadius: 28, boxShadow: "0 8px 32px rgba(0,0,0,0.12)" },
  cardFace: { borderRadius: 28, overflow: "hidden" },
});
