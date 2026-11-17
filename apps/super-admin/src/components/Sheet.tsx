import React, { type ReactNode } from "react";
import { ScrollView, StyleSheet, Text, View, type DimensionValue } from "react-native";
import { AppModal } from "@repo/app-ui";
import { KeyboardAwareScreen, Pressable, X, type useOverlayState } from "@repo/ui";

export interface SheetState {
  name?: string;
  backdropName?: string;
  isOpen: boolean;
  isPrepared?: boolean;
  close: () => void;
}

/** What `useOverlayState` and `useItemSheet` have in common, for the sheets below. */
export const closable = ({ name, isOpen, setIsOpen }: ReturnType<typeof useOverlayState>): SheetState => ({
  name,
  isOpen,
  close: () => setIsOpen(false),
});

interface SheetProps {
  sheet: SheetState;
  title: string;
  note?: string;
  /** Next to the title, in front of the close button. */
  aside?: ReactNode;
  height?: DimensionValue;
  /** Stays at the bottom, below what scrolls. */
  footer?: ReactNode;
  /** Has fields: keeps the one being typed in above the keyboard. */
  isForm?: boolean;
  children: ReactNode;
}

/** Tall bottom sheet of the details and the forms. */
export function Sheet({ sheet, title, note, aside, height = "92%", footer, isForm, children }: SheetProps) {
  return (
    <AppModal
      visible={sheet.isOpen}
      name={sheet.name}
      backdropName={sheet.backdropName}
      keepMounted={sheet.isPrepared}
      onClose={sheet.close}
      height={height}
      className="bg-[#F7F7F7]"
    >
      <View className="flex-row items-center gap-3 px-5 pb-3 pt-6">
        <View className="flex-1">
          <Text numberOfLines={1} className="font-anton text-2xl leading-[32px] uppercase text-[#1A1A1A]">
            {title}
          </Text>
          {note ? (
            <Text numberOfLines={1} className="text-xs font-semibold text-gray-400">
              {note}
            </Text>
          ) : null}
        </View>
        {aside}
        <Pressable
          onPress={sheet.close}
          accessibilityRole="button"
          accessibilityLabel="Đóng"
          className="h-11 w-11 items-center justify-center rounded-2xl bg-white active:scale-95"
          style={styles.button}
        >
          <X size={20} color="#1A1A1A" strokeWidth={2.4} />
        </Pressable>
      </View>
      {isForm ? (
        <KeyboardAwareScreen safeBottom={false} bottomOffset={72} contentContainerStyle={styles.content}>
          {children}
        </KeyboardAwareScreen>
      ) : (
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
          {children}
        </ScrollView>
      )}
      {footer ? <View className="flex-row gap-3 border-t border-gray-100 bg-white px-4 py-3">{footer}</View> : null}
    </AppModal>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 32, gap: 12 },
  button: { boxShadow: "0 2px 8px rgba(0,0,0,0.06)" },
});
