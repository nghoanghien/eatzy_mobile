import React from "react";
import { Text, View, type NativeScrollEvent, type NativeSyntheticEvent, type RefreshControlProps } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ArrowLeft, KeyboardAwareScreen, Pressable } from "@repo/ui";
import { FadeMask } from "../ui/FadeMask";
import { usePageSide } from "../ui/wide";

/** What the Profile tab hands to each of its sub pages. */
export interface SubPageShell {
  title: string;
  subtitle?: string;
  onBack: () => void;
  refreshControl?: React.ReactElement<RefreshControlProps>;
  /** Read out for the button that leaves the page. */
  backLabel?: string;
}

interface ProfileSubPageProps extends SubPageShell {
  children: React.ReactNode;
  /** Stays at the bottom of the screen, over the content. */
  footer?: React.ReactNode;
  onEndReached?: () => void;
}

/** Sticky title, scrolling content and an optional action bar fixed to the bottom. */
export function ProfileSubPage({
  title,
  subtitle,
  onBack,
  backLabel = "Back",
  refreshControl,
  children,
  footer,
  onEndReached,
}: ProfileSubPageProps) {
  const insets = useSafeAreaInsets();
  const side = usePageSide(720);

  const checkEnd = ({ nativeEvent: e }: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (e.contentOffset.y + e.layoutMeasurement.height > e.contentSize.height - 200) onEndReached?.();
  };

  return (
    <View className="flex-1">
      <KeyboardAwareScreen
        safeBottom={false}
        bottomOffset={24}
        refreshControl={refreshControl}
        stickyHeaderIndices={[0]}
        onMomentumScrollEnd={checkEnd}
        onScrollEndDrag={checkEnd}
        contentContainerStyle={{ paddingHorizontal: side, paddingBottom: insets.bottom + 100 }}
      >
        <FadeMask style={{ marginBottom: 8, marginHorizontal: -side }}>
          <View className="bg-[#F7F7F7] pb-4" style={{ paddingTop: insets.top + 16, paddingHorizontal: side }}>
            <View className="flex-row items-center gap-4">
              <Pressable
                onPress={onBack}
                accessibilityLabel={backLabel}
                className="w-10 h-10 rounded-full bg-white border border-gray-100 items-center justify-center active:scale-90"
                style={{ boxShadow: "0 1px 2px rgba(0,0,0,0.05)" }}
              >
                <ArrowLeft size={20} color="#374151" />
              </Pressable>
              <View className="flex-1">
                <Text className="text-[32px] leading-[40px] font-bold text-[#1A1A1A] font-anton uppercase tracking-tight">
                  {title}
                </Text>
                {subtitle ? <Text className="text-sm font-medium text-gray-500 mt-0.5">{subtitle}</Text> : null}
              </View>
            </View>
          </View>
        </FadeMask>
        {children}
      </KeyboardAwareScreen>
      {footer ? (
        <View pointerEvents="box-none" className="absolute bottom-0 left-0 right-0">
          {footer}
        </View>
      ) : null}
    </View>
  );
}
