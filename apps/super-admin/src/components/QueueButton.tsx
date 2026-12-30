import React from "react";
import { Text, View } from "react-native";
import { usePageWidth } from "@repo/app-ui";
import { ChevronRight, Pressable, type LucideIcon } from "@repo/ui";
import { count } from "@repo/app-ui/kit";

interface QueueButtonProps {
  icon: LucideIcon;
  label: string;
  /** What waits: `3 drivers`, from `driver`. */
  noun: string;
  /** `undefined` while it is not known. */
  total?: number;
  /** For the header of a tablet, instead of a card over the list. */
  isSmall?: boolean;
  onPress: () => void;
}

/** What an admin has to look at, and how much of it there is. */
export function QueueButton({ icon: Icon, label, noun, total, isSmall, onPress }: QueueButtonProps) {
  const hasRoom = usePageWidth() >= 900;
  const waits = !!total;
  return isSmall ? (
    <Pressable
      onPress={onPress}
      hitSlop={4}
      accessibilityRole="button"
      accessibilityLabel={total === undefined ? label : `${label}: ${count(total, noun)}`}
      className="h-12 flex-row items-center gap-2 rounded-[20px] border-2 border-white bg-[#EAECEF] pl-3.5 pr-2.5 active:scale-95"
      style={{ boxShadow: "0 1px 3px rgba(0,0,0,0.08)" }}
    >
      <Icon size={18} color="#6B7280" strokeWidth={2.5} />
      {hasRoom ? <Text className="text-[13px] font-bold tracking-tight text-gray-600">{label}</Text> : null}
      <View
        className={`h-7 min-w-[28px] items-center justify-center rounded-xl px-1.5 ${waits ? "bg-amber-100" : "bg-white"}`}
      >
        <Text className={`text-[13px] font-bold ${waits ? "text-amber-700" : "text-gray-400"}`}>{total ?? "··"}</Text>
      </View>
    </Pressable>
  ) : (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      className="flex-row items-center gap-4 rounded-[32px] bg-[#ECEEF0] p-5 active:scale-[0.98]"
    >
      <View className="h-12 w-12 items-center justify-center rounded-2xl bg-white">
        <Icon size={22} color="#4B5563" strokeWidth={2.3} />
      </View>
      <View className="flex-1">
        <Text className="text-[10px] font-bold uppercase tracking-wider text-gray-500">{label}</Text>
        <Text className="font-anton text-2xl font-bold leading-[34px] text-gray-800">
          {total === undefined ? "..." : count(total, noun)}
        </Text>
      </View>
      <ChevronRight size={20} color="#6B7280" />
    </Pressable>
  );
}
