import React from "react";
import { Text, View } from "react-native";
import { Pressable, X } from "@repo/ui";

interface TransferHeaderProps {
  title: string;
  subtitle: string;
  closeLabel: string;
  onClose: () => void;
}

export function TransferHeader({ title, subtitle, closeLabel, onClose }: TransferHeaderProps) {
  return (
    <View className="flex-row items-center justify-between gap-4 px-6 pb-4 pt-7">
      <View className="flex-1">
        <Text className="text-[22px] font-extrabold leading-[29px] tracking-tight text-[#1A1A1A]">{title}</Text>
        <Text numberOfLines={1} className="mt-0.5 text-[15px] font-medium leading-[22px] text-gray-500">
          {subtitle}
        </Text>
      </View>
      <Pressable
        onPress={onClose}
        accessibilityLabel={closeLabel}
        className="h-10 w-10 items-center justify-center rounded-full bg-gray-200/70 active:scale-95"
      >
        <X size={20} color="#6B7280" />
      </Pressable>
    </View>
  );
}
