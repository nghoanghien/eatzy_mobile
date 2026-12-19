import React from "react";
import { Text, View, type DimensionValue } from "react-native";
import { BlurredBackdrop, SheetPanel } from "@repo/app-ui";
import { Overlay, OverlayBackdrop, X, Pressable } from "@repo/ui";

interface GreenSheetProps {
  visible: boolean;
  /** From `useOverlayState`, so that the sheet moves at the tap. */
  name?: string;
  onClose: () => void;
  /** Big uppercase title in the pale-green header. */
  title: string;
  /** Dark chip next to the subtitle (e.g. "3 ITEMS", "WARNING"). */
  badge?: string;
  subtitle?: string;
  children: React.ReactNode;
  /** Sheet max height (default 85%). */
  maxHeight?: DimensionValue;
  /** The page behind it out of focus. */
  isBlurred?: boolean;
  /** Build it before it is opened. */
  keepMounted?: boolean;
}

/**
 * The recurring "pale green header + white body" bottom sheet used by the cart,
 * delivery-limit warning and similar confirmation dialogs in the web customer app.
 */
export function GreenSheet({
  visible,
  name,
  onClose,
  title,
  badge,
  subtitle,
  children,
  maxHeight = "85%",
  isBlurred = false,
  keepMounted,
}: GreenSheetProps) {
  return (
    <Overlay visible={visible} name={name} keepMounted={keepMounted} animationType="panel" onRequestClose={onClose}>
      <View className="flex-1 justify-end">
        {isBlurred ? (
          <BlurredBackdrop onPress={onClose} />
        ) : (
          <OverlayBackdrop className="bg-black/40" onPress={onClose} />
        )}
        <SheetPanel maxWidth={520} maxHeight={maxHeight} className="bg-white">
          <View
            className="flex-row items-center justify-between px-5 py-5 pb-4 bg-[#E4F8D5] rounded-[40px]"
            style={{ boxShadow: "0 1px 2px rgba(0,0,0,0.05)" }}
          >
            <View className="gap-1 flex-1 pr-3">
              <Text
                numberOfLines={1}
                className="text-2xl font-anton font-bold uppercase tracking-tight leading-6 text-[#154D1B]"
              >
                {title}
              </Text>
              {(badge || subtitle) && (
                <View className="flex-row items-center gap-2 mt-0.5">
                  {badge ? (
                    <View className="px-2 h-7 justify-center bg-[#154D1B] rounded-xl">
                      <Text className="text-[9px] font-black font-anton text-white uppercase">{badge}</Text>
                    </View>
                  ) : null}
                  {subtitle ? (
                    <Text className="text-[9px] text-[#154D1B]/50 font-bold uppercase tracking-widest">
                      • {subtitle}
                    </Text>
                  ) : null}
                </View>
              )}
            </View>
            <Pressable
              onPress={onClose}
              className="w-10 h-10 rounded-full bg-white items-center justify-center active:scale-95"
            >
              <X size={20} color="#154D1B" strokeWidth={3} />
            </Pressable>
          </View>
          {children}
        </SheetPanel>
      </View>
    </Overlay>
  );
}
