import React, { useState } from "react";
import { Text, View } from "react-native";
import type { AdminDashboard } from "@repo/api";
import { Activity, Pressable } from "@repo/ui";
import { ago, Card, TONES } from "@repo/app-ui/kit";
import { orderStatus } from "@/shared/labels";

const FIRST = 5;

export function ActivityList({ activities }: { activities: AdminDashboard["recentActivities"] }) {
  const [isLong, setIsLong] = useState(false);
  const shown = isLong ? activities : activities.slice(0, FIRST);
  return (
    <View className="px-3">
      <Card
        title="Recent Activity"
        icon={Activity}
        aside={
          activities.length > FIRST ? (
            <Pressable onPress={() => setIsLong(!isLong)} hitSlop={12} className="active:opacity-60">
              <Text className="text-[13px] font-bold text-gray-500">{isLong ? "Show less" : "View all"}</Text>
            </Pressable>
          ) : null
        }
      >
        <View className="gap-4">
          {shown.map(({ id, description, status, timestamp }) => {
            const { label, tone } = orderStatus(status);
            return (
              <View key={id}>
                <Text numberOfLines={1} className="text-sm font-bold text-gray-900">
                  {description}
                </Text>
                <Text className="mt-0.5 text-xs font-medium text-gray-500">
                  <Text style={{ color: TONES[tone].dot }}>{label}</Text> · {ago(timestamp)}
                </Text>
              </View>
            );
          })}
          {shown.length === 0 ? (
            <Text className="py-4 text-center text-[13px] font-medium text-gray-400">No activity yet</Text>
          ) : null}
        </View>
      </Card>
    </View>
  );
}
