import React from "react";
import { View, Text, TouchableOpacity } from "react-native";
import { cn } from "../tailwind";
import { haptic } from "../utils/haptics";

export interface NavTabItem {
  id: string;
  label: string;
  icon?: string;
  badge?: number;
}

export interface LiquidGlassNavigationProps {
  tabs: NavTabItem[];
  activeTab: string;
  onTabChange: (id: string) => void;
  className?: string;
}

export const LiquidGlassNavigation: React.FC<LiquidGlassNavigationProps> = ({
  tabs,
  activeTab,
  onTabChange,
  className,
}) => {
  return (
    <View className={cn("px-4 pb-4 pt-2 bg-transparent", className)}>
      <View className="flex-row items-center justify-around bg-dark-card/90 border border-dark-border py-2 px-3 rounded-full shadow-2xl">
        {tabs.map((tab) => {
          const isActive = tab.id === activeTab;
          return (
            <TouchableOpacity
              key={tab.id}
              activeOpacity={0.8}
              onPress={() => {
                if (tab.id !== activeTab) {
                  haptic.selection();
                }
                onTabChange(tab.id);
              }}
              className={cn(
                "flex-row items-center gap-1.5 px-4 py-2 rounded-full",
                isActive && "bg-lime-500"
              )}
            >
              {tab.icon ? (
                <Text className={isActive ? "text-black text-sm font-bold" : "text-gray-400 text-sm"}>
                  {tab.icon}
                </Text>
              ) : null}
              <Text
                className={cn(
                  "text-xs font-semibold tracking-wide",
                  isActive ? "text-black font-bold" : "text-gray-400"
                )}
              >
                {tab.label}
              </Text>
              {tab.badge && tab.badge > 0 ? (
                <View className="bg-red-500 rounded-full px-1.5 py-0.2">
                  <Text className="text-white text-[10px] font-bold">{tab.badge}</Text>
                </View>
              ) : null}
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
};

export const AnimatedTabNavigation = LiquidGlassNavigation;
export default LiquidGlassNavigation;
