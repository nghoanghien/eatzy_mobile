import React, { useEffect, useState, useTransition, type ReactNode } from "react";
import { ScrollView, StyleSheet, Text, View, type DimensionValue } from "react-native";
import { AppModal, ShimmerBox } from "..";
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
  /** Small, below the title. */
  subtitle?: string;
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

/**
 * Whether what is inside can be built. A sheet that is only built at the tap comes up with a skeleton first: to wait for
 * a long form would leave the tap without an answer.
 */
function useFilled({ isOpen, isPrepared = false }: SheetState) {
  const isMounted = isOpen || isPrepared;
  const [isFilled, setIsFilled] = useState(isPrepared && !isOpen);
  if (isPrepared && !isOpen && !isFilled) setIsFilled(true);
  const [, startTransition] = useTransition();
  useEffect(() => {
    if (!isMounted) setIsFilled(false);
    else if (!isFilled) {
      const frame = requestAnimationFrame(() => startTransition(() => setIsFilled(true)));
      return () => cancelAnimationFrame(frame);
    }
  }, [isFilled, isMounted, startTransition]);
  return isFilled;
}

/** Tall bottom sheet of the details and the forms. */
export function Sheet(props: SheetProps) {
  const { sheet, title, subtitle, icon, aside, height = "92%", footer, isForm } = props;
  const children = useFilled(sheet) ? props.children : <SheetShimmer />;
  return (
    <AppModal
      visible={sheet.isOpen}
      name={sheet.name}
      backdropName={sheet.backdropName}
      keepMounted={sheet.isPrepared}
      onClose={sheet.close}
      height={height}
    >
      <SheetHeader title={title} subtitle={subtitle} icon={icon} aside={aside} onClose={sheet.close} />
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

interface SheetHeaderProps extends Pick<SheetProps, "title" | "subtitle" | "icon" | "aside"> {
  onClose: () => void;
}

/** In the colour of the sheet and without a line below it, like that of an order in the customer app. */
export function SheetHeader({ title, subtitle, icon: Icon, aside, onClose }: SheetHeaderProps) {
  return (
    <View className="flex-row items-center gap-3 px-6 pb-3 pt-6">
      {Icon ? (
        <View
          className="h-10 w-10 items-center justify-center rounded-2xl bg-[#1A1A1A]"
          style={{ boxShadow: "0 10px 15px -3px rgba(0,0,0,0.1)" }}
        >
          <Icon size={20} color="#FFFFFF" />
        </View>
      ) : null}
      <View className="flex-1">
        <Text
          numberOfLines={1}
          className="font-anton text-2xl font-bold uppercase leading-[32px] tracking-tight text-[#1A1A1A]"
        >
          {title}
        </Text>
        {subtitle ? <Text className="mt-0.5 text-xs font-semibold text-gray-500">{subtitle}</Text> : null}
      </View>
      {aside}
      <RoundButton icon={X} label="Close" onPress={onClose} />
    </View>
  );
}

/** Two cards of a form or of details, while they are being built. */
export function SheetShimmer() {
  return (
    <>
      {[3, 4].map((lines) => (
        <View key={lines} className="gap-5 rounded-[32px] border border-gray-100/50 bg-white p-5">
          <ShimmerBox tone="gray100" className="h-4 w-32 rounded-md" />
          {Array.from({ length: lines }, (_, i) => (
            <View key={i} className="gap-2">
              <ShimmerBox tone="gray100" className="h-2.5 w-20 rounded-md" />
              <ShimmerBox tone="gray100" className="h-12 rounded-3xl" />
            </View>
          ))}
        </View>
      ))}
    </>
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
      style={styles.round}
    >
      {isBusy ? <LoadingSpinner size={18} color="#78C841" /> : <Icon size={20} color="#4B5563" />}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 12, paddingTop: 12, paddingBottom: 32, gap: 12 },
  round: { boxShadow: "0 1px 3px rgba(0,0,0,0.1)" },
  footer: { boxShadow: "0 -4px 20px rgba(0,0,0,0.05)" },
});
