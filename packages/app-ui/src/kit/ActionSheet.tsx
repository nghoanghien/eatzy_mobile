import React from "react";
import { Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Overlay, OverlayBackdrop, OverlayPanel, Pressable, type LucideIcon } from "@repo/ui";
import type { SheetState } from "./Sheet";

export interface RowAction {
  icon: LucideIcon;
  label: string;
  onPress: () => void;
  isDanger?: boolean;
}

/** What can be done with one row of a list. */
export function ActionSheet({ sheet, title, actions }: { sheet: SheetState; title: string; actions: RowAction[] }) {
  const insets = useSafeAreaInsets();
  return (
    <Overlay
      visible={sheet.isOpen}
      name={sheet.name}
      keepMounted={sheet.isPrepared}
      animationType="panel"
      onRequestClose={sheet.close}
    >
      <View className="flex-1 justify-end">
        <OverlayBackdrop name={sheet.backdropName} className="bg-black/40" onPress={sheet.close} />
        <OverlayPanel
          damping={18}
          className="rounded-t-[40px] bg-white px-4 pt-3"
          style={{ paddingBottom: insets.bottom + 16 }}
        >
          <View className="mb-4 h-1.5 w-11 self-center rounded-full bg-gray-200" />
          <Text
            numberOfLines={1}
            className="mb-2 px-3 font-anton text-2xl font-bold uppercase leading-[34px] tracking-tight text-[#1A1A1A]"
          >
            {title}
          </Text>
          {actions.map(({ icon: Icon, label, onPress, isDanger }) => (
            <Pressable
              key={label}
              onPress={() => {
                sheet.close();
                onPress();
              }}
              accessibilityRole="button"
              className="flex-row items-center gap-4 rounded-3xl px-3 py-2.5 active:scale-[0.98] active:bg-gray-50"
            >
              <View
                className={`h-10 w-10 items-center justify-center rounded-full ${isDanger ? "bg-red-50" : "bg-gray-50"}`}
              >
                <Icon size={20} color={isDanger ? "#EF4444" : "#4B5563"} />
              </View>
              <Text className={`flex-1 text-[15px] font-bold ${isDanger ? "text-red-600" : "text-[#1A1A1A]"}`}>
                {label}
              </Text>
            </Pressable>
          ))}
        </OverlayPanel>
      </View>
    </Overlay>
  );
}
