import React from "react";
import { Text, View } from "react-native";
import { Check, Pressable, haptic, type LucideIcon, type useOverlayState } from "@repo/ui";
import { Sheet, closable } from "../kit/Sheet";

interface OptionsSheetProps<T extends string> {
  state: ReturnType<typeof useOverlayState>;
  title: string;
  icon: LucideIcon;
  /** `detail` stands at the right. */
  options: { id: T; label: string; detail?: string }[];
  value: T;
  onPick: (id: T) => void;
}

const ROW = 64;
/** Title and bottom of the sheet. */
const REST = 162;

/** One of a few. It is chosen with the tap, which also closes the sheet. */
export function OptionsSheet<T extends string>({ state, title, icon, options, value, onPick }: OptionsSheetProps<T>) {
  const sheet = closable(state);
  return (
    <Sheet sheet={sheet} title={title} icon={icon} height={REST + options.length * ROW}>
      <View className="gap-2">
        {options.map(({ id, label, detail }) => {
          const isOn = id === value;
          return (
            <Pressable
              key={id}
              onPress={() => {
                haptic.selection();
                onPick(id);
                sheet.close();
              }}
              accessibilityRole="button"
              accessibilityLabel={detail ? `${label}: ${detail}` : label}
              accessibilityState={{ selected: isOn }}
              className={`h-14 flex-row items-center gap-3 rounded-[24px] border px-5 active:scale-95 ${
                isOn ? "border-lime-500 bg-lime-50" : "border-gray-100 bg-white"
              }`}
            >
              <Text numberOfLines={1} className="flex-1 text-[15px] font-bold text-[#1A1A1A]">
                {label}
              </Text>
              {detail ? <Text className="text-sm font-semibold text-gray-500">{detail}</Text> : null}
              {isOn ? <Check size={18} color="#65A30D" strokeWidth={2.8} /> : null}
            </Pressable>
          );
        })}
      </View>
    </Sheet>
  );
}
