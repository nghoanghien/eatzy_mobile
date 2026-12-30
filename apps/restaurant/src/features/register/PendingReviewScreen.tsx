import React, { useEffect } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useQuery } from "@tanstack/react-query";
import { ShimmerBox, tabTarget, usePageSide } from "@repo/app-ui";
import { Button } from "@repo/app-ui/kit";
import { AlertTriangle, CheckCircle, Clock, ImageWithFallback, MotiView } from "@repo/ui";
import { useRestaurantSession } from "@/features/auth";
import { applicationQuery } from "@/features/auth/application";
import { useLogout } from "@/features/auth/session";
import { FIRST_TAB } from "@/features/navigation/tabs";
import { isUndecided } from "@/services/restaurant-api/store";

const GLOW = "0 20px 50px rgba(120,200,65,0.3)";
const LOOKS = {
  ready: {
    title: "Your Store Is Approved",
    text: "Welcome to Eatzy. Add your dishes and your opening hours, and open whenever you are ready.",
    icon: CheckCircle,
    back: "bg-lime-500",
    ink: "#FFFFFF",
    glow: GLOW,
  },
  refused: {
    title: "One More Thing",
    text: "Your store was not approved yet. Read why below, change it and send it again.",
    icon: AlertTriangle,
    back: "bg-red-50",
    ink: "#DC2626",
    glow: "0 20px 50px rgba(220,38,38,0.15)",
  },
  waiting: {
    title: "Application in Review",
    text: "An administrator looks at your store. This page shows the result as soon as it is there, and we'll email you too.",
    icon: Clock,
    back: "bg-[#1A1A1A]",
    ink: "#A3E635",
    glow: GLOW,
  },
} as const;

/** Where an owner waits for the answer to their application. */
export function PendingReviewScreen() {
  const insets = useSafeAreaInsets();
  const side = usePageSide(520, 16);
  const logout = useLogout();
  const { epoch, user } = useRestaurantSession();
  const { data: store, isError } = useQuery({ ...applicationQuery(epoch, user?.id), refetchInterval: 8_000 });
  const state = store?.status === "REJECTED" ? "refused" : store && !isUndecided(store) ? "ready" : "waiting";
  const { title, text, icon: Icon, back, ink, glow } = LOOKS[state];

  useEffect(() => {
    if (store === null) router.replace("/application");
  }, [store]);

  const start = () => {
    tabTarget.set(FIRST_TAB);
    router.replace("/orders");
  };

  return (
    <View className="flex-1 bg-[#F7F7F7]" style={{ paddingTop: insets.top }}>
      <StatusBar style="dark" />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingTop: 48, paddingHorizontal: side, paddingBottom: 24 }}
      >
        <MotiView
          key={state}
          from={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ type: "spring", stiffness: 300, damping: 20 }}
          className={`h-20 w-20 items-center justify-center self-center rounded-full ${back}`}
          style={{ boxShadow: glow }}
        >
          <Icon size={38} color={ink} strokeWidth={2.5} />
        </MotiView>
        <Text className="mt-6 text-center text-3xl font-black tracking-tight text-[#1A1A1A]">{title}</Text>
        <Text className="mt-2 px-4 text-center text-sm font-medium leading-5 text-gray-500">{text}</Text>
        {isError ? (
          <Text className="mt-4 text-center text-sm font-bold text-red-600">
            Could not reach the server. Trying again…
          </Text>
        ) : null}
        <View className="mt-8 gap-3">
          {store ? (
            <>
              {state === "refused" && store.rejectionReason ? (
                <View className="rounded-[28px] bg-red-50 p-5">
                  <Text className="text-[11px] font-bold uppercase text-red-400">What to change</Text>
                  <Text className="mt-1.5 text-[15px] font-bold leading-[22px] text-red-600">
                    {store.rejectionReason}
                  </Text>
                </View>
              ) : null}
              <View className="flex-row items-center gap-4 rounded-[28px] border border-gray-100 bg-white p-4">
                <ImageWithFallback
                  source={store.avatarUrl || undefined}
                  containerClassName="h-16 w-16 overflow-hidden rounded-[20px]"
                />
                <View className="flex-1 gap-1">
                  <Text className="text-[17px] font-bold tracking-tight text-[#1A1A1A]">{store.name}</Text>
                  <Text className="text-[13px] font-medium leading-[18px] text-gray-500">{store.address}</Text>
                </View>
              </View>
            </>
          ) : (
            <ShimmerBox tone="gray100" className="h-24 rounded-[28px]" />
          )}
        </View>
      </ScrollView>
      <View
        className="flex-row gap-3 rounded-t-[32px] bg-white pt-4"
        style={[styles.footer, { paddingHorizontal: side + 4, paddingBottom: insets.bottom + 12 }]}
      >
        {state === "ready" ? null : (
          <Button label="Log out" look="plain" isWide={state === "waiting"} onPress={() => void logout()} />
        )}
        {state === "ready" ? <Button label="Go to My Store" onPress={start} /> : null}
        {state === "refused" ? <Button label="Change It" onPress={() => router.replace("/application")} /> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  /** As below the application itself. */
  footer: { boxShadow: "0 -4px 20px rgba(0,0,0,0.05)" },
});
