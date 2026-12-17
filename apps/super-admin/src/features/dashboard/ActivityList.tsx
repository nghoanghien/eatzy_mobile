import React, { useState } from "react";
import { Text, View } from "react-native";
import type { AdminDashboard } from "@repo/api";
import { useIdleReady } from "@repo/app-ui";
import { Activity, Pressable, useOverlayState } from "@repo/ui";
import { ago, Card, closable, Sheet, TONES } from "@repo/app-ui/kit";
import { orderStatus } from "@/shared/labels";

type Activities = AdminDashboard["recentActivities"];

const FIRST = 5;
const ROW = 38;
const GAP = 16;

interface ActivityListProps {
  activities: Activities;
  /** On a tablet: as many as fit in the height that is left. The others are in a window of their own. */
  isFitted?: boolean;
}

export function ActivityList({ activities, isFitted = false }: ActivityListProps) {
  const [isLong, setIsLong] = useState(false);
  const [room, setRoom] = useState(FIRST);
  const all = useOverlayState();
  const isPrepared = useIdleReady(2500, isFitted);
  const least = isFitted ? room : FIRST;
  const shown = isLong && !isFitted ? activities : activities.slice(0, least);
  const rows = shown.map((activity) => <ActivityRow key={activity.id} {...activity} />);
  const nothing = <Text className="py-4 text-center text-[13px] font-medium text-gray-400">No activity yet</Text>;

  return (
    <View className={isFitted ? "grow" : ""}>
      <Card
        title="Recent Activity"
        icon={Activity}
        isTall={isFitted}
        aside={
          activities.length > least ? (
            <Pressable
              onPress={() => (isFitted ? all.setIsOpen(true) : setIsLong(!isLong))}
              hitSlop={12}
              className="active:opacity-60"
            >
              <Text className="text-[13px] font-bold text-gray-500">
                {isLong && !isFitted ? "Show less" : "View all"}
              </Text>
            </Pressable>
          ) : null
        }
      >
        {activities.length === 0 ? (
          nothing
        ) : isFitted ? (
          <View
            className="grow"
            style={{ minHeight: FIRST * (ROW + GAP) - GAP }}
            onLayout={(e) => setRoom(Math.max(1, Math.floor((e.nativeEvent.layout.height + GAP) / (ROW + GAP))))}
          >
            {/* Apart from the layout, or the rows would hold up the height they have to fit in */}
            <View className={`absolute inset-0 ${activities.length >= room ? "justify-between" : "gap-4"}`}>
              {rows}
            </View>
          </View>
        ) : (
          <View className="gap-4">{rows}</View>
        )}
      </Card>
      {isFitted ? (
        <Sheet sheet={{ ...closable(all), isPrepared }} title="Recent Activity" icon={Activity} height="80%">
          <Card>
            <View className="gap-4">
              {activities.map((activity) => (
                <ActivityRow key={activity.id} {...activity} />
              ))}
            </View>
          </Card>
        </Sheet>
      ) : null}
    </View>
  );
}

function ActivityRow({ description, status, timestamp }: Activities[number]) {
  const { label, tone } = orderStatus(status);
  return (
    <View>
      <Text numberOfLines={1} className="text-sm font-bold text-gray-900">
        {description}
      </Text>
      <Text className="mt-0.5 text-xs font-medium text-gray-500">
        <Text style={{ color: TONES[tone].dot }}>{label}</Text> · {ago(timestamp)}
      </Text>
    </View>
  );
}
