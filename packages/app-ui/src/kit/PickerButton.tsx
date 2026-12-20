import React, { useEffect, useRef, useState, type ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";
import {
  ChevronDown,
  MotiView,
  Overlay,
  Pressable,
  Transition,
  useOverlayClosing,
  useOverlayName,
  useOverlayRest,
  useOverlayState,
  type LucideIcon,
} from "@repo/ui";
import { useIdleReady } from "../hooks/useIdleReady";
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
  /** The card is built before it is asked for, and so is there with the tap. For a page, which has only a few. */
  isPrebuilt?: boolean;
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
  isPrebuilt = false,
  children,
}: PickerButtonProps) {
  const [anchor, setAnchor] = useState<Anchor | null>(null);
  const { name, isOpen, setIsOpen } = useOverlayState();
  const box = useRef<View>(null);
  const close = () => setIsOpen(false);
  const wide = width ?? anchor?.width ?? 0;

  // Not `measureInWindow`: that one counts from below the status bar, and the card would cover the button
  const measure = (done?: () => void) =>
    box.current?.measure((_x, _y, w, height, x, y) => {
      setAnchor((last) =>
        last && last.x === x && last.y === y && last.width === w && last.height === height
          ? last
          : { x, y, width: w, height },
      );
      done?.();
    });
  const isReady = useIdleReady(1200, isPrebuilt);
  useEffect(() => {
    if (isReady) measure();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- where the button is by then, a tap measures it again
  }, [isReady]);

  return (
    <View ref={box} collapsable={false}>
      <Pressable
        onPress={() => measure(() => setIsOpen(true))}
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${value}`}
        accessibilityState={{ expanded: isOpen }}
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
            <MotiView animate={{ rotate: isOpen ? "180deg" : "0deg" }} transition={{ type: "timing", duration: 200 }}>
              <ChevronDown size={14} color="#9CA3AF" />
            </MotiView>
          </>
        )}
      </Pressable>
      <Overlay
        visible={isOpen}
        name={name}
        keepMounted={isReady && !!anchor}
        animationType="panel"
        onRequestClose={close}
      >
        {anchor ? (
          <Card
            width={wide}
            top={anchor.y + anchor.height + GAP}
            left={align === "right" ? anchor.x + anchor.width - wide : anchor.x}
            onClose={close}
          >
            {children(close)}
          </Card>
        ) : null}
      </Overlay>
    </View>
  );
}

interface CardProps {
  width: number;
  top: number;
  left: number;
  onClose: () => void;
  children: ReactNode;
}

/** Comes and goes by itself, without waiting for anything else to be drawn. */
function Card({ width, top, left, onClose, children }: CardProps) {
  return (
    <>
      <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Close" />
      <Transition
        name={useOverlayName()}
        isOpen={!useOverlayClosing()}
        kind="fade"
        closedOpacity={0}
        duration={150}
        isEager
        onRest={useOverlayRest() ?? undefined}
      >
        <View collapsable={false} pointerEvents="box-none" style={StyleSheet.absoluteFill}>
          <View
            className="absolute overflow-hidden rounded-[28px] border border-gray-100 bg-white"
            style={[styles.card, { width, top, left }]}
          >
            {children}
          </View>
        </View>
      </Transition>
    </>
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
