import React, { useState } from "react";
import { Text, View } from "react-native";
import type { AdminDashboard } from "@repo/api";
import { Activity, Pressable, ShoppingBag } from "@repo/ui";
import { Card } from "@/components/Details";
import { TONES } from "@/components/Pill";
import { ago } from "@/shared/format";
import { orderStatus } from "@/shared/labels";

const FIRST = 5;

export function ActivityList({ activities }: { activities: AdminDashboard["recentActivities"] }) {
  const [isLong, setIsLong] = useState(false);
  const shown = isLong ? activities : activities.slice(0, FIRST);
  return (
    <View className="px-4">
      <Card
        title="Hoạt động gần đây"
        icon={Activity}
        aside={
          activities.length > FIRST ? (
            <Pressable onPress={() => setIsLong(!isLong)} hitSlop={12} className="active:opacity-60">
              <Text className="text-[13px] font-bold text-gray-500">{isLong ? "Thu gọn" : "Xem tất cả"}</Text>
            </Pressable>
          ) : null
        }
      >
        <View className="gap-4">
          {shown.map(({ id, description, status, timestamp }) => {
            const { label, tone } = orderStatus(status);
            return (
              <View key={id} className="flex-row items-center gap-3">
                <View
                  className="h-11 w-11 items-center justify-center rounded-2xl"
                  style={{ backgroundColor: TONES[tone].back }}
                >
                  <ShoppingBag size={18} color={TONES[tone].dot} strokeWidth={2.3} />
                </View>
                <View className="flex-1">
                  <Text numberOfLines={1} className="text-sm font-bold text-gray-900">
                    {description}
                  </Text>
                  <Text className="mt-0.5 text-xs font-medium text-gray-500">
                    {label} · {ago(timestamp)}
                  </Text>
                </View>
              </View>
            );
          })}
          {shown.length === 0 ? (
            <Text className="py-4 text-center text-[13px] font-medium text-gray-400">Chưa có hoạt động nào</Text>
          ) : null}
        </View>
      </Card>
    </View>
  );
}
