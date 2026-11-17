import React from "react";
import { Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Overlay, OverlayBackdrop, OverlayPanel, Pressable, type LucideIcon } from "@repo/ui";
import type { SheetState } from "./Sheet";

export interface RowAction {
  icon: LucideIcon;
  label: string;
  note?: string;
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
          className="rounded-t-[36px] bg-white px-4 pt-3"
          style={{ paddingBottom: insets.bottom + 16 }}
        >
          <View className="mb-4 h-1.5 w-11 self-center rounded-full bg-gray-200" />
          <Text numberOfLines={1} className="mb-2 px-3 font-anton text-xl leading-[30px] uppercase text-[#1A1A1A]">
            {title}
          </Text>
          {actions.map(({ icon: Icon, label, note, onPress, isDanger }) => (
            <Pressable
              key={label}
              onPress={() => {
                sheet.close();
                onPress();
              }}
              accessibilityRole="button"
              className="flex-row items-center gap-4 rounded-[22px] px-3 py-3 active:scale-[0.98] active:bg-gray-50"
            >
              <View
                className={`h-11 w-11 items-center justify-center rounded-2xl ${isDanger ? "bg-red-50" : "bg-gray-100"}`}
              >
                <Icon size={19} color={isDanger ? "#DC2626" : "#1A1A1A"} strokeWidth={2.3} />
              </View>
              <View className="flex-1">
                <Text className={`text-[15px] font-bold ${isDanger ? "text-red-600" : "text-gray-900"}`}>{label}</Text>
                {note ? <Text className="text-xs font-medium text-gray-400">{note}</Text> : null}
              </View>
            </Pressable>
          ))}
        </OverlayPanel>
      </View>
    </Overlay>
  );
}
