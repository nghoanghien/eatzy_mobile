import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { BackdropBlur } from "@repo/app-ui";
import { useOrderChatCount } from "@repo/app-ui/chat";
import type { OrderResponse } from "@repo/types";
import { MessageCircle, Phone, Pressable } from "@repo/ui";

/** Looks out from behind the small panel. */
export function CustomerCard({ order, onCall }: { order: OrderResponse; onCall: () => void }) {
  const unread = useOrderChatCount(order.id);
  const name = order.customer?.name ?? "Eatzy customer";
  return (
    <View className="h-[130px] flex-row items-start gap-3 px-8 pt-[18px]">
      <View pointerEvents="none" className="absolute inset-0 overflow-hidden rounded-t-[40px]" style={styles.face}>
        <BackdropBlur radius={12} fallbackColor="rgba(176,186,200,0.98)" />
        <View className="absolute inset-0 bg-slate-400/50" />
      </View>
      <View className="h-11 w-11 items-center justify-center rounded-full border-2 border-white/50 bg-white/40">
        <Text className="text-lg font-bold text-black">{name.trim().split(" ").pop()?.[0]?.toUpperCase()}</Text>
      </View>
      <View className="h-11 flex-1 justify-center">
        <Text numberOfLines={1} className="text-[15px] font-bold leading-[19px] text-black">
          {name}
        </Text>
        <Text className="text-xs font-medium text-black/50">{order.customer?.phoneNumber ?? "No phone number"}</Text>
      </View>
      <Pressable
        onPress={() => router.push({ pathname: "/messages", params: { orderId: String(order.id) } })}
        accessibilityRole="button"
        accessibilityLabel={unread > 0 ? `Messages, ${unread} unread` : "Messages"}
        className="mt-0.5 h-10 w-10 items-center justify-center rounded-full bg-white/60 active:scale-95"
      >
        <MessageCircle size={20} color="#000000" />
        {unread > 0 ? (
          <View className="absolute -right-1 -top-1 h-[18px] min-w-[18px] items-center justify-center rounded-full border border-white bg-lime-400 px-1">
            <Text className="text-[10px] font-black text-black">{unread}</Text>
          </View>
        ) : null}
      </Pressable>
      <Pressable
        onPress={onCall}
        accessibilityRole="button"
        accessibilityLabel="Call the customer"
        className="mt-0.5 h-10 w-10 items-center justify-center rounded-full bg-white/60 active:scale-95"
      >
        <Phone size={20} color="#000000" />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({ face: { boxShadow: "0 -4px 20px rgba(0,0,0,0.06)" } });
