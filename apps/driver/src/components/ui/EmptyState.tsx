import React from "react";
import { Pressable, Text, View } from "react-native";
import { MotiView, ChevronRight, type LucideIcon } from "@repo/ui";

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: React.ReactNode;
  buttonText?: string;
  buttonIcon?: LucideIcon;
  onButtonPress?: () => void;
  className?: string;
}

/** Light-surface empty state copied from `app-customer` (port of web `EmptyState`). */
export function EmptyState({
  icon: Icon,
  title,
  description,
  buttonText,
  buttonIcon: ButtonIcon,
  onButtonPress,
  className = "",
}: EmptyStateProps) {
  return (
    <MotiView
      from={{ opacity: 0, translateY: 20 }}
      animate={{ opacity: 1, translateY: 0 }}
      className={`items-center justify-center w-full ${className}`}
    >
      <View className="mb-6">
        <View className="w-20 h-20 rounded-[32px] bg-gray-50 items-center justify-center border-2 border-white">
          <Icon size={40} color="#E5E7EB" strokeWidth={2} />
        </View>
      </View>

      <Text className="text-base font-bold tracking-tight text-[#1A1A1A] mb-1 text-center">{title}</Text>
      <Text className="text-gray-400 text-[11px] font-medium leading-4 max-w-[220px] text-center">
        {description}
      </Text>

      {buttonText ? (
        <View className="bg-[#E4F8D5] rounded-full p-1.5 mt-6 self-center">
          <Pressable
            onPress={onButtonPress}
            className="h-[60px] bg-primary rounded-full flex-row items-center justify-center px-12 gap-3 active:scale-[0.98]"
          >
            {ButtonIcon ? <ButtonIcon size={20} color="#154D1B" strokeWidth={2.5} /> : null}
            <Text className="text-xl font-anton font-black tracking-tight uppercase text-[#154D1B]">
              {buttonText}
            </Text>
            <ChevronRight size={18} color="#154D1B" strokeWidth={3} />
          </Pressable>
        </View>
      ) : null}
    </MotiView>
  );
}
