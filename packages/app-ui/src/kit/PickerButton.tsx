import React, { useRef, useState, type ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";
import { ChevronDown, MotiView, Overlay, Pressable, type LucideIcon } from "@repo/ui";
import type { Anchor } from "../ui/DatePickerPopover";

const GAP = 8;

interface PickerButtonProps {
  icon: LucideIcon;
  label: string;
  value: string;
  /** Of the card that opens below; as wide as the button without it. */
  width?: number;
  align?: "left" | "right";
  /** Looks like the text fields around it. */
  isField?: boolean;
  /** Drawn in place of the button. */
  face?: ReactNode;
  children: (close: () => void) => ReactNode;
}

/** What a page shows at the moment, and a card below it to choose something else. */
export function PickerButton({
  icon: Icon,
  label,
  value,
  width,
  align = "left",
  isField,
  face,
  children,
}: PickerButtonProps) {
  const [anchor, setAnchor] = useState<Anchor | null>(null);
  const box = useRef<View>(null);
  const close = () => setAnchor(null);
  const wide = width ?? anchor?.width ?? 0;

  return (
    <View ref={box} collapsable={false}>
      <Pressable
        // Not `measureInWindow`: that one counts from below the status bar, and the card would cover the button
        onPress={() => box.current?.measure((_x, _y, w, height, x, y) => setAnchor({ x, y, width: w, height }))}
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${value}`}
        accessibilityState={{ expanded: !!anchor }}
        className={`flex-row items-center gap-2 active:scale-[0.98] ${
          face
            ? ""
            : isField
              ? "h-14 rounded-3xl border border-gray-200 bg-white px-4"
              : "h-[50px] rounded-[20px] border-2 border-white bg-slate-50 px-3"
        }`}
        style={isField || face ? undefined : styles.button}
      >
        {face ?? (
          <>
            <View className="h-7 w-7 items-center justify-center rounded-lg bg-gray-100">
              <Icon size={16} color="#6B7280" />
            </View>
            <View className="flex-1">
              <Text className="text-[9px] font-bold uppercase leading-[12px] tracking-wider text-gray-400">
                {label}
              </Text>
              <Text numberOfLines={1} className="text-xs font-bold leading-[16px] text-gray-900">
                {value}
              </Text>
            </View>
            <MotiView animate={{ rotate: anchor ? "180deg" : "0deg" }} transition={{ type: "timing", duration: 200 }}>
              <ChevronDown size={14} color="#9CA3AF" />
            </MotiView>
          </>
        )}
      </Pressable>
      <Overlay visible={!!anchor} onRequestClose={close}>
        {anchor ? (
          <View className="flex-1">
            <Pressable style={StyleSheet.absoluteFill} onPress={close} accessibilityLabel="Close" />
            <MotiView
              from={{ translateY: 10, scale: 0.98, opacity: 0 }}
              animate={{ translateY: 0, scale: 1, opacity: 1 }}
              transition={{ type: "timing", duration: 180 }}
              className="absolute overflow-hidden rounded-[28px] border border-gray-100 bg-white"
              style={[
                styles.card,
                {
                  width: wide,
                  top: anchor.y + anchor.height + GAP,
                  left: align === "right" ? anchor.x + anchor.width - wide : anchor.x,
                },
              ]}
            >
              {children(close)}
            </MotiView>
          </View>
        ) : null}
      </Overlay>
    </View>
  );
}

interface PickerListProps<T extends string> {
  options: readonly { value: T; label: string; icon?: LucideIcon }[];
  value: T;
  onChoose: (value: T) => void;
}

/** One out of a few, for inside the card above. */
export const PickerList = <T extends string>({ options, value, onChoose }: PickerListProps<T>) => (
  <View className="p-1.5">
    {options.map(({ value: id, label, icon: Icon }) => {
      const isOn = id === value;
      return (
        <Pressable
          key={id}
          onPress={() => onChoose(id)}
          accessibilityRole="menuitem"
          accessibilityState={{ selected: isOn }}
          className={`h-11 flex-row items-center gap-2.5 rounded-[20px] px-3.5 ${isOn ? "bg-lime-50" : "active:bg-gray-50"}`}
        >
          {Icon ? <Icon size={16} color={isOn ? "#4D7C0F" : "#6B7280"} /> : null}
          <Text className={`text-[13px] font-bold ${isOn ? "text-lime-700" : "text-gray-600"}`}>{label}</Text>
        </Pressable>
      );
    })}
  </View>
);

const styles = StyleSheet.create({
  button: { boxShadow: "inset 0 0 20px rgba(0,0,0,0.05)" },
  card: { boxShadow: "0 20px 50px rgba(0,0,0,0.16)" },
});
