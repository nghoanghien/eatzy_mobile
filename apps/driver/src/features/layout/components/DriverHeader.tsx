import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { usePathname, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { BellRing, Glass, MotiView, cn, haptic } from "@repo/ui";
import { useUIStore } from "@/store/uiStore";

interface DriverHeaderProps {
  /** Override visibility (defaults to `useUIStore.isHeaderVisible`). */
  visible?: boolean;
}

const formatVnd = (amount: number) =>
  new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(amount);

/**
 * Floating top bar for the Driver app (port of web `DriverHeader.tsx`, styled to match `app-customer`).
 * Left: Notification bell + `my.Eatzy` logo.
 * Right: Total Income display.
 * Hidden automatically on `/history`, `/wallet`, and `/messages`.
 */
export default function DriverHeader({
  visible: visibleProp,
}: DriverHeaderProps) {
  const pathname = usePathname();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const storeVisible = useUIStore((s) => s.isHeaderVisible);
  const visible = visibleProp ?? storeVisible;
  const unreadCount = 10;
  const totalEarnings = 0;


  const isHome = pathname === "/home" || pathname === "/";
  const isHidden =
    pathname.includes("/history") ||
    pathname.includes("/wallet") ||
    pathname.includes("/messages");

  if (isHidden) return null;

  const handleLogoPress = () => {
    if (isHome) return;
    haptic.selection();
    router.replace("/home" as never);
  };

  const handleOpenMessages = () => {
    router.push("/messages" as never);
  };

  const buttonClass = isHome
    ? "bg-white/75 border border-white/40"
    : "bg-gray-100 border border-gray-200";
  const iconColor = isHome ? "#1F2937" : "#111827";

  const BADGE =
    "absolute min-w-[18px] h-[18px] px-1 rounded-full bg-primary items-center justify-center border border-white";

  return (
    <MotiView
      animate={{ translateY: visible ? 0 : -140 }}
      transition={{ type: "spring", damping: 25, stiffness: 120 }}
      className="absolute top-0 left-0 right-0 z-50"
      pointerEvents="box-none"
    >
      <Glass
        style={[
          { paddingTop: insets.top + 8 },
          isHome ? styles.homeShadow : undefined,
        ]}
        className={
          isHome
            ? "px-3.5 pb-3 rounded-b-[32px] bg-[#F7F7F7]/85 border-b border-white/40 overflow-hidden"
            : "px-3.5 pb-3 bg-[#F7F7F7]/90 overflow-hidden"
        }
      >
        <View className="flex-row items-center justify-between">
          {/* Left: Notification Bell + Logo */}
          <View className="flex-row items-center gap-2">
            <Pressable onPress={handleOpenMessages} className="relative overflow-visible active:scale-95">
              <Glass
                className={` w-10 h-10 rounded-2xl items-center justify-center ${buttonClass}`}
              >
                <BellRing size={20} strokeWidth={2.3} color={iconColor} />
              </Glass>
              {unreadCount > 0 && (
                <MotiView
                  from={{ scale: 0.6, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className={`${BADGE} -top-2 -left-2`}
                >
                  <Text className="text-black text-[10px] font-black">{unreadCount}</Text>
                </MotiView>
              )}
            </Pressable>

            <Pressable onPress={handleLogoPress} className="active:scale-95">
              <Text
                className={`text-2xl font-black font-anton tracking-tight ${isHome ? "text-gray-500" : "text-gray-900"
                  }`}
              >
                my.
                <Text className={isHome ? "text-gray-400" : "text-gray-700"}>
                  Eatzy
                </Text>
              </Text>
            </Pressable>
          </View>

          {/* Right: Total Income */}
          <View className="items-end pr-1">
            <Text className="text-[9px] font-anton font-extrabold uppercase tracking-[0.2em] leading-none mb-1 text-gray-400">
              Total Income
            </Text>
            <Text
              className={cn("text-base font-anton font-bold tracking-tight leading-none",
                isHome ? "text-gray-700" : "text-gray-900"
              )}
            >
              {totalEarnings === null || totalEarnings === undefined
                ? "—"
                : formatVnd(totalEarnings)}
            </Text>
          </View>
        </View>
      </Glass>
    </MotiView>
  );
}

const styles = StyleSheet.create({
  homeShadow: {
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.09,
    shadowRadius: 24,
    elevation: 8,
  },
});

