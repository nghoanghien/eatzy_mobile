import React, { type ReactNode } from "react";
import { Text, View } from "react-native";
import { Pressable, X, type LucideIcon } from "@repo/ui";

interface DrawerHeaderProps {
  icon: LucideIcon;
  title: string;
  subtitle: string;
  onClose: () => void;
  /** Between the title and the cross. */
  children?: ReactNode;
}

/** On top of the drawers that come up from the bottom of a tablet. */
export function DrawerHeader({ icon: Icon, title, subtitle, onClose, children }: DrawerHeaderProps) {
  return (
    <View className="z-20 h-[100px] flex-row items-center gap-5 border-b border-gray-100 bg-white px-8">
      <View className="flex-shrink flex-row items-center gap-4">
        <View className="h-12 w-12 items-center justify-center rounded-2xl border border-lime-100 bg-lime-50">
          <Icon size={24} color="#65A30D" />
        </View>
        <View className="flex-shrink">
          <Text numberOfLines={1} className="font-anton text-2xl font-bold uppercase leading-[34px] text-[#1A1A1A]">
            {title}
          </Text>
          <Text numberOfLines={1} className="text-sm font-medium text-gray-500">
            {subtitle}
          </Text>
        </View>
      </View>
      <View className="min-w-0 flex-1 flex-row items-center justify-end">{children}</View>
      <Pressable
        onPress={onClose}
        accessibilityLabel="Close"
        className="h-12 w-12 items-center justify-center rounded-full bg-gray-100 active:scale-90"
      >
        <X size={22} color="#4B5563" />
      </Pressable>
    </View>
  );
}
