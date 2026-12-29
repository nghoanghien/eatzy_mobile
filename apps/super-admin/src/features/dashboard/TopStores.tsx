import React from "react";
import { ScrollView, Text, View } from "react-native";
import type { AdminDashboard } from "@repo/api";
import { ChevronRight, Plus, Pressable } from "@repo/ui";
import { Avatar, shortVnd } from "@repo/app-ui/kit";
import { useAreas } from "@/features/auth/useAreas";
import { openTab } from "@/features/navigation/openTab";
import { useUIStore } from "@/store/uiStore";

const SHADOW = { boxShadow: "0 4px 25px rgba(0,0,0,0.03)" };

/** The stores that sold most, in a row that scrolls sideways. */
export function TopStores({ stores }: { stores: AdminDashboard["topRestaurants"] }) {
  const mayManage = useAreas().may("STORES");
  return (
    <View className="rounded-[32px] border border-gray-100/50 bg-white py-5" style={SHADOW}>
      <View className="mb-4 flex-row items-center justify-between px-5">
        <Text className="text-base font-bold tracking-tight text-[#1A1A1A]">Top Stores</Text>
        {mayManage ? (
          <Pressable
            onPress={() => openTab("restaurants")}
            hitSlop={12}
            accessibilityRole="button"
            className="flex-row items-center gap-1 active:opacity-60"
          >
            <Text className="text-[13px] font-bold text-gray-500">View all</Text>
            <ChevronRight size={15} color="#6B7280" strokeWidth={2.5} />
          </Pressable>
        ) : null}
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="gap-4 px-5">
        {mayManage ? (
          <Pressable
            onPress={() => {
              useUIStore.getState().setWantsNewStore(true);
              openTab("restaurants");
            }}
            accessibilityRole="button"
            className="w-[84px] items-center gap-2 active:scale-95"
          >
            <View className="h-16 w-16 items-center justify-center rounded-full border-2 border-dashed border-gray-300">
              <Plus size={24} color="#9CA3AF" />
            </View>
            <Text className="text-xs font-bold text-gray-500">Add new</Text>
          </Pressable>
        ) : null}
        {stores.map(({ id, name, type, revenue, image }) => (
          <View key={id} className="w-[96px] items-center">
            <Avatar isStore uri={image} size={64} radius={32} />
            <Text numberOfLines={1} className="mt-2 text-xs font-bold text-gray-900">
              {name}
            </Text>
            <Text numberOfLines={1} className="text-[11px] font-medium text-gray-400">
              {type}
            </Text>
            <Text numberOfLines={1} className="font-anton text-[15px] font-bold leading-[23px] text-lime-600">
              {shortVnd(revenue)}
            </Text>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}
