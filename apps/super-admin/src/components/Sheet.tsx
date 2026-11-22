import React, { type ReactNode } from "react";
import { ScrollView, StyleSheet, Text, View, type DimensionValue } from "react-native";
import { AppModal } from "@repo/app-ui";
import { KeyboardAwareScreen, LoadingSpinner, Pressable, X, type LucideIcon, type useOverlayState } from "@repo/ui";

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
  /** In a black square in front of the title. */
  icon?: LucideIcon;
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
export function Sheet({ sheet, title, icon, aside, height = "92%", footer, isForm, children }: SheetProps) {
  return (
    <AppModal
      visible={sheet.isOpen}
      name={sheet.name}
      backdropName={sheet.backdropName}
      keepMounted={sheet.isPrepared}
      onClose={sheet.close}
      height={height}
    >
      <SheetHeader title={title} icon={icon} aside={aside} onClose={sheet.close} />
      {isForm ? (
        <KeyboardAwareScreen safeBottom={false} bottomOffset={72} contentContainerStyle={styles.content}>
          {children}
        </KeyboardAwareScreen>
      ) : (
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
          {children}
        </ScrollView>
      )}
      {footer ? (
        <View className="flex-row gap-3 rounded-t-[28px] bg-white px-4 pb-3 pt-4" style={styles.footer}>
          {footer}
        </View>
      ) : null}
    </AppModal>
  );
}

interface SheetHeaderProps extends Pick<SheetProps, "title" | "icon" | "aside"> {
  onClose: () => void;
}

export function SheetHeader({ title, icon: Icon, aside, onClose }: SheetHeaderProps) {
  return (
    <View className="flex-row items-center gap-3 border-b border-gray-100 bg-white px-6 py-5">
      {Icon ? (
        <View
          className="h-10 w-10 items-center justify-center rounded-2xl bg-[#1A1A1A]"
          style={{ boxShadow: "0 10px 15px -3px rgba(0,0,0,0.1)" }}
        >
          <Icon size={20} color="#FFFFFF" />
        </View>
      ) : null}
      <Text
        numberOfLines={1}
        className="flex-1 font-anton text-2xl font-bold uppercase leading-[32px] tracking-tight text-[#1A1A1A]"
      >
        {title}
      </Text>
      {aside}
      <RoundButton icon={X} label="Close" onPress={onClose} />
    </View>
  );
}

interface RoundButtonProps {
  icon: LucideIcon;
  label: string;
  onPress: () => void;
  isBusy?: boolean;
}

/** Small gray button at the end of a title. */
export function RoundButton({ icon: Icon, label, onPress, isBusy }: RoundButtonProps) {
  return (
    <Pressable
      onPress={onPress}
      disabled={isBusy}
      hitSlop={6}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ busy: isBusy }}
      className="h-10 w-10 items-center justify-center rounded-full bg-gray-100 active:scale-95"
    >
      {isBusy ? <LoadingSpinner size={18} color="#78C841" /> : <Icon size={20} color="#4B5563" />}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 12, paddingTop: 12, paddingBottom: 32, gap: 12 },
  footer: { boxShadow: "0 -4px 20px rgba(0,0,0,0.05)" },
});
