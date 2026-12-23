import React from "react";
import { Text, View } from "react-native";
import { Overlay, OverlayBackdrop, Pressable, type LucideIcon } from "@repo/ui";
import { SheetPanel } from "../ui/SheetPanel";
import { useIsTablet } from "../ui/wide";
import type { SheetState } from "./Sheet";

export interface RowAction {
  icon: LucideIcon;
  label: string;
  onPress: () => void;
  isDanger?: boolean;
  /** Of its button in a table. */
  tone?: "lime" | "amber";
}

/** What can be done with one row of a list. */
export function ActionSheet({ sheet, title, actions }: { sheet: SheetState; title: string; actions: RowAction[] }) {
  const isTablet = useIsTablet();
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
        <SheetPanel
          hasOwnGrip
          damping={18}
          maxWidth={440}
          bottom={16}
          className={`bg-white px-4 ${isTablet ? "pt-6" : "pt-3"}`}
        >
          {/* A window in the middle of a tablet does not look as if it could be pulled down */}
          {isTablet ? null : <View className="mb-4 h-1.5 w-11 self-center rounded-full bg-gray-200" />}
          <Text numberOfLines={1} className="mb-2 px-3 text-lg font-bold tracking-tight text-[#1A1A1A]">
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
        </SheetPanel>
      </View>
    </Overlay>
  );
}
