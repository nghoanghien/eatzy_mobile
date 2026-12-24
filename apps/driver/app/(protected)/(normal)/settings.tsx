import React, { useRef, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ChevronUp, MotiView, haptic, toast } from "@repo/ui";
import {
  useKeepAwakeSetting,
  useHapticsSetting,
  useSoundSetting,
} from "@repo/hooks";
import { SwitchButton } from "@/components/ui/SwitchButton";
import { CodLimitSlider } from "@/features/settings";
import { mockLocationEmitter } from "@/features/online";
import { useUIStore } from "@/store/uiStore";

const DEFAULT_COD_LIMIT = 2_000_000;

const formatCurrency = (value: number) =>
  new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(value);

/**
 * Driver Settings screen (port of web `settings/page.tsx` + native device settings).
 * Currently uses local mock state for Auto-Accept & COD Limit; ready to wire `useDriverProfile`.
 */
export default function DriverSettingsPage() {
  const insets = useSafeAreaInsets();
  const scrollRef = useRef<ScrollView>(null);
  const lastScrollY = useRef(0);

  const setBottomNavVisible = useUIStore((s) => s.setBottomNavVisible);
  const [showScrollToTop, setShowScrollToTop] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  // Driver dispatch settings (mock local state until API integration)
  const [autoAccept, setAutoAccept] = useState(true);
  const [savedCodLimit, setSavedCodLimit] = useState(DEFAULT_COD_LIMIT);
  const [codLimit, setCodLimit] = useState(DEFAULT_COD_LIMIT);
  const [isUpdating, setIsUpdating] = useState(false);

  // Native device settings (persisted via @repo/hooks)
  const { keepAwakeWhenOnline, setKeepAwakeWhenOnline } = useKeepAwakeSetting();
  const { hapticsEnabled, setHapticsEnabled } = useHapticsSetting();
  const { soundEnabled, setSoundEnabled } = useSoundSetting();
  const [isSimulatingGps, setIsSimulatingGps] = useState(() =>
    mockLocationEmitter.isRunning()
  );

  const isChanged = codLimit !== savedCodLimit;

  const handleRefresh = async () => {
    setRefreshing(true);
    await new Promise((resolve) => setTimeout(resolve, 600));
    setRefreshing(false);
  };

  const handleUpdateCodLimit = async () => {
    if (isUpdating || !isChanged) return;
    setIsUpdating(true);
    haptic.medium();
    // Mock update delay — will call `PUT /api/v1/driver-profiles` in integration phase
    await new Promise((resolve) => setTimeout(resolve, 500));
    setSavedCodLimit(codLimit);
    setIsUpdating(false);
    toast.success("Đã cập nhật hạn mức tiền mặt (COD)", {
      description: `Hạn mức mới: ${formatCurrency(codLimit)}`,
    });
  };

  const handleToggleMockGps = () => {
    haptic.selection();
    if (mockLocationEmitter.isRunning()) {
      mockLocationEmitter.stop();
      setIsSimulatingGps(false);
    } else {
      mockLocationEmitter.start(5000);
      setIsSimulatingGps(true);
    }
  };

  const handleScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const currentY = e.nativeEvent.contentOffset.y;
    const diff = currentY - lastScrollY.current;
    lastScrollY.current = currentY;

    if (Math.abs(diff) < 3) return;

    if (diff > 5 && currentY > 24) {
      setBottomNavVisible(false);
    } else if (diff < -5) {
      setBottomNavVisible(true);
    }

    if (diff > 0 || currentY < 320) {
      setShowScrollToTop(false);
    } else if (diff < -15) {
      setShowScrollToTop(true);
    }
  };

  const scrollToTop = () => {
    haptic.selection();
    scrollRef.current?.scrollTo({ y: 0, animated: true });
  };

  return (
    <View className="flex-1 bg-[#F7F7F7]">
      <ScrollView
        ref={scrollRef}
        showsVerticalScrollIndicator={false}
        onScroll={handleScroll}
        scrollEventThrottle={16}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            progressViewOffset={insets.top + 68}
            tintColor="#78C841"
            colors={["#78C841"]}
          />
        }
        contentContainerStyle={{
          paddingTop: insets.top + 76,
          paddingHorizontal: 12,
          paddingBottom: 136,
        }}
      >
        <View className="w-full max-w-[640px] self-center gap-3">
          {/* Card 1: Auto Accept Setting */}
          <View
            style={styles.cardShadow}
            className="bg-white rounded-[40px] p-6 flex-row items-center justify-between"
          >
            <View className="flex-1 pr-4">
              <Text className="font-extrabold text-lg tracking-tight text-[#1A1A1A]">
                Tự động nhận đơn
              </Text>
              <Text className="text-xs text-gray-400 font-semibold mt-1 leading-5">
                Hệ thống sẽ tự động gán đơn hàng mới cho bạn
              </Text>
            </View>
            <SwitchButton
              active={autoAccept}
              onToggle={() => setAutoAccept((prev) => !prev)}
              accessibilityLabel="Tự động nhận đơn"
            />
          </View>

          {/* Card 2: COD Limit Setting */}
          <View style={styles.cardShadow} className="bg-white rounded-[40px] p-6 gap-7">
            <View className="gap-5">
              <View>
                <Text className="font-extrabold text-lg tracking-tight text-[#1A1A1A]">
                  Hạn mức tiền mặt (COD)
                </Text>
                <Text className="text-xs text-gray-400 font-semibold mt-1 leading-5">
                  Giá trị đơn hàng tối đa bạn có thể nhận
                </Text>
              </View>

              <View className="items-center py-2">
                <Text className="text-3xl font-black text-primary tracking-tighter">
                  {formatCurrency(codLimit)}
                </Text>
              </View>
            </View>

            <View className="gap-5">
              <View className="px-1">
                <CodLimitSlider
                  min={100_000}
                  max={5_000_000}
                  step={100_000}
                  value={codLimit}
                  onChange={setCodLimit}
                />
              </View>

              <Pressable
                disabled={isUpdating || !isChanged}
                onPress={handleUpdateCodLimit}
                style={!isUpdating && isChanged ? styles.ctaShadow : undefined}
                className={`w-full py-5 rounded-[24px] flex-row items-center justify-center gap-2.5 active:scale-[0.98] ${
                  isUpdating || !isChanged ? "bg-gray-200" : "bg-[#1A1A1A]"
                }`}
              >
                {isUpdating ? (
                  <ActivityIndicator size="small" color="#111827" />
                ) : null}
                <Text
                  className={`font-bold text-[13px] uppercase tracking-tight ${
                    isUpdating || !isChanged ? "text-gray-500" : "text-white"
                  }`}
                >
                  {isUpdating ? "Đang cập nhật..." : "Cập nhật hạn mức"}
                </Text>
              </Pressable>
            </View>
          </View>

          {/* Card 3: Native Device Preferences (moved cleanly from Home) */}
          <View style={styles.cardShadow} className="bg-white rounded-[40px] p-6 gap-5">
            <View>
              <Text className="font-extrabold text-lg tracking-tight text-[#1A1A1A]">
                Thiết bị & Thông báo
              </Text>
              <Text className="text-xs text-gray-400 font-semibold mt-1 leading-5">
                Tùy chỉnh màn hình, rung phản hồi và âm báo chuyến xe
              </Text>
            </View>

            <View className="flex-row items-center justify-between pt-1">
              <View className="flex-1 pr-4">
                <Text className="font-bold text-sm text-[#1A1A1A]">
                  Giữ màn hình luôn sáng khi Online
                </Text>
                <Text className="text-[11px] text-gray-400 font-medium mt-0.5 leading-4">
                  {keepAwakeWhenOnline
                    ? "Màn hình luôn bật khi trực tuyến để không lỡ đơn mới"
                    : "Đang tắt để tiết kiệm pin"}
                </Text>
              </View>
              <SwitchButton
                active={keepAwakeWhenOnline}
                onToggle={() => setKeepAwakeWhenOnline(!keepAwakeWhenOnline)}
                accessibilityLabel="Giữ màn hình luôn sáng khi Online"
              />
            </View>

            <View className="h-[1px] bg-gray-100" />

            <View className="flex-row items-center justify-between">
              <View className="flex-1 pr-4">
                <Text className="font-bold text-sm text-[#1A1A1A]">
                  Rung phản hồi
                </Text>
                <Text className="text-[11px] text-gray-400 font-medium mt-0.5 leading-4">
                  {hapticsEnabled
                    ? "Rung nhẹ khi quẹt xác nhận đơn và đổi trạng thái"
                    : "Đang tắt rung khi tương tác"}
                </Text>
              </View>
              <SwitchButton
                active={hapticsEnabled}
                onToggle={() => {
                  const next = !hapticsEnabled;
                  setHapticsEnabled(next);
                  if (next) haptic.medium();
                }}
                accessibilityLabel="Rung phản hồi"
              />
            </View>

            <View className="h-[1px] bg-gray-100" />

            <View className="flex-row items-center justify-between">
              <View className="flex-1 pr-4">
                <Text className="font-bold text-sm text-[#1A1A1A]">
                  Âm báo chuyến xe
                </Text>
                <Text className="text-[11px] text-gray-400 font-medium mt-0.5 leading-4">
                  {soundEnabled
                    ? "Phát chuông báo khi có lời mời đơn hàng mới"
                    : "Đang tắt âm báo đơn mới"}
                </Text>
              </View>
              <SwitchButton
                active={soundEnabled}
                onToggle={() => {
                  const next = !soundEnabled;
                  setSoundEnabled(next);
                  if (next) haptic.medium();
                }}
                accessibilityLabel="Âm báo chuyến xe"
              />
            </View>
          </View>

          {/* DEV ONLY: Mock GPS Emitter */}
          {__DEV__ && (
            <View
              style={styles.cardShadow}
              className="bg-white rounded-[32px] px-6 py-4 flex-row items-center justify-between"
            >
              <View className="flex-1 pr-3">
                <Text className="text-xs font-extrabold text-[#1A1A1A]">
                  Dev Mock GPS Emitter
                </Text>
                <Text className="text-[10px] text-gray-400 font-medium mt-0.5">
                  Phát tọa độ giả lập Q.1 → Bình Thạnh mỗi 5 giây
                </Text>
              </View>
              <Pressable
                onPress={handleToggleMockGps}
                className={`px-3.5 py-2 rounded-full border active:scale-95 ${
                  isSimulatingGps
                    ? "bg-rose-50 border-rose-200"
                    : "bg-lime-50 border-lime-300"
                }`}
              >
                <Text
                  className={`text-[11px] font-black ${
                    isSimulatingGps ? "text-rose-600" : "text-lime-700"
                  }`}
                >
                  {isSimulatingGps ? "Dừng giả lập" : "Bật giả lập"}
                </Text>
              </Pressable>
            </View>
          )}

          {/* Version Info */}
          <View className="pt-6 items-center opacity-30">
            <Text className="text-[10px] font-bold text-gray-400 uppercase tracking-[0.35em]">
              Eatzy Driver v1.0.4.STB
            </Text>
          </View>
        </View>
      </ScrollView>

      {/* Floating Scroll To Top Button */}
      {showScrollToTop && (
        <MotiView
          from={{ opacity: 0, scale: 0.6 }}
          animate={{ opacity: 1, scale: 1 }}
          className="absolute right-5 z-50"
          style={{ bottom: Math.max(insets.bottom, 8) + 92 }}
        >
          <Pressable
            onPress={scrollToTop}
            style={styles.fabShadow}
            className="w-12 h-12 rounded-full bg-primary items-center justify-center active:scale-90"
          >
            <ChevronUp size={24} color="#FFFFFF" strokeWidth={3} />
          </Pressable>
        </MotiView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  cardShadow: {
    boxShadow: '0 2px 8px rgba(0, 0, 0, 0.02)',
  },
  ctaShadow: {
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.2,
    shadowRadius: 16,
    elevation: 6,
  },
  fabShadow: {
    shadowColor: "#78C841",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 12,
    elevation: 6,
  },
});
