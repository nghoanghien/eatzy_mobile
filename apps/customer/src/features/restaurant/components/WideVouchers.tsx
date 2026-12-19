import React, { useEffect, useState } from "react";
import { Easing, Animated as NativeAnimated, Text, View } from "react-native";
import Animated, {
  scrollTo,
  useAnimatedRef,
  useAnimatedStyle,
  useFrameCallback,
  useSharedValue,
  withSpring,
  type SharedValue,
} from "react-native-reanimated";
import { lift } from "@repo/app-ui";
import { formatVnd } from "@repo/lib";
import type { Voucher } from "@repo/types";
import { ChevronLeft, MotiView, Pressable, Tag, Truck } from "@repo/ui";
import { useRestaurantVouchers } from "../hooks/useRestaurantVouchers";
import { PhotoGlass } from "./PhotoGlass";

const CLOSED_WIDTH = 490;
const CLOSED_HEIGHT = 92;
const OPEN_HEIGHT = 185;
const RADIUS = 48;
const CARD_WIDTH = 260;
const SPRING = { stiffness: 220, damping: 32, mass: 0.8 };
/** Dp in a millisecond. */
const PACE = 0.05;

const STRIP_SHADOW = lift(16, "-20px -10px 60px rgba(0,0,0,0.15)");
const TAG_SHADOW = lift(8, "0 10px 20px rgba(0,0,0,0.2)");

const isFreeShip = (voucher: Voucher) => voucher.discountType === "FREESHIP";
const worth = (voucher: Voucher) =>
  isFreeShip(voucher)
    ? "FREE SHIP"
    : voucher.discountType === "PERCENTAGE"
      ? `-${voucher.discountValue}%`
      : `-${formatVnd(voucher.discountValue || 0)}`;

interface WideVouchersProps {
  restaurantId: number | null;
  /** The photo they lie on. */
  src?: string;
  width: number;
  height: number;
}

/**
 * In the lower right corner of the photo of a tablet: a strip of glass with some of the vouchers. A tap lets it grow over
 * the whole width, with more about each of them (web: as the mouse gets there).
 */
export function WideVouchers({ restaurantId, src, width, height }: WideVouchersProps) {
  const { data: vouchers = [] } = useRestaurantVouchers(restaurantId);
  const [isOpen, setIsOpen] = useState(false);
  const progress = useSharedValue(0);
  useEffect(() => {
    progress.value = withSpring(isOpen ? 1 : 0, SPRING);
  }, [isOpen, progress]);

  const closedWidth = Math.min(CLOSED_WIDTH, width - 72);
  const openHeight = Math.min(OPEN_HEIGHT, height - 64);
  // As large as when it is open all the time, and moved out of the photo, which cuts it off. So nothing is laid out anew
  const awayX = width - closedWidth;
  const awayY = openHeight - CLOSED_HEIGHT;
  const strip = useAnimatedStyle(() => ({
    transform: [{ translateX: awayX * (1 - progress.value) }, { translateY: awayY * (1 - progress.value) }],
  }));
  // The glass stays where the photo is
  const glass = useAnimatedStyle(() => ({
    transform: [{ translateX: -awayX * (1 - progress.value) }, { translateY: -awayY * (1 - progress.value) }],
  }));
  const closedFace = useAnimatedStyle(() => ({ opacity: Math.max(0, 1 - progress.value * 2.5) }));
  const openFace = useAnimatedStyle(() => ({ opacity: Math.max(0, progress.value * 2 - 1) }));

  if (vouchers.length === 0) return null;
  const shown = vouchers.slice(0, 10);

  return (
    <MotiView
      from={{ opacity: 0, translateY: 60 }}
      animate={{ opacity: 1, translateY: 0 }}
      transition={{ type: "spring", stiffness: 100, damping: 20, delay: 100 }}
      pointerEvents="box-none"
      className="absolute inset-0 justify-end"
    >
      {isOpen ? (
        <Pressable
          className="absolute inset-0"
          sound="close"
          accessibilityLabel="Fewer vouchers"
          onPress={() => setIsOpen(false)}
        />
      ) : null}
      <Animated.View
        className="overflow-hidden border-l border-t border-white/40 bg-gray-100"
        style={[
          { width, height: openHeight, borderTopLeftRadius: RADIUS, borderTopRightRadius: RADIUS },
          STRIP_SHADOW,
          strip,
        ]}
      >
        <Animated.View className="absolute inset-0" style={glass}>
          <PhotoGlass src={src} placeholderMode="horizontal" width={width} height={height} opacity={0.42} />
        </Animated.View>

        <Animated.View
          pointerEvents={isOpen ? "none" : "auto"}
          className="absolute left-0 top-0"
          style={[{ width: closedWidth, height: CLOSED_HEIGHT }, closedFace]}
        >
          <Pressable
            onPress={() => setIsOpen(true)}
            sound="open"
            accessibilityLabel="All vouchers"
            className="flex-1 flex-row items-center pl-8 pr-9"
          >
            <SwayingArrow />
            <View className="flex-1 flex-row items-center justify-end gap-7 pr-6">
              {shown
                .slice(0, closedWidth > 450 ? 2 : 1)
                .reverse()
                .map((v) => (
                  <View key={v.id} className="items-end">
                    <Text
                      numberOfLines={1}
                      className={`font-anton text-[22px] leading-[32px] ${isFreeShip(v) ? "text-blue-600" : "text-[#1A1A1A]"}`}
                    >
                      {worth(v)}
                    </Text>
                    <Text numberOfLines={1} className="text-[10px] font-bold uppercase text-black/50">
                      Min {formatVnd(v.minOrderValue || 0)}
                    </Text>
                  </View>
                ))}
            </View>
            <View className="flex-row items-center gap-3 border-l border-black/10 pl-6">
              <View className="items-end">
                <Text className="font-anton text-[17px] uppercase leading-[26px] tracking-widest text-[#1A1A1A]">
                  Vouchers
                </Text>
                <Text className="text-[9px] font-bold uppercase text-black/50">Great deals</Text>
              </View>
              <View
                className="h-11 w-11 items-center justify-center rounded-2xl bg-[#1A1A1A]"
                style={[{ transform: [{ rotate: "3deg" }] }, TAG_SHADOW]}
              >
                <Tag size={20} color="#A3E635" />
              </View>
            </View>
          </Pressable>
        </Animated.View>

        <Animated.View pointerEvents={isOpen ? "auto" : "none"} className="absolute inset-0" style={openFace}>
          <VoucherRow
            vouchers={shown}
            width={width}
            isOpen={isOpen}
            opened={progress}
            onPress={() => setIsOpen(false)}
          />
        </Animated.View>
      </Animated.View>
    </MotiView>
  );
}

/** Never stops, so not with Reanimated: that would run JavaScript for every frame of the page. */
function SwayingArrow() {
  const [x] = useState(() => new NativeAnimated.Value(-2));
  useEffect(() => {
    const to = (toValue: number) =>
      NativeAnimated.timing(x, { toValue, duration: 1000, easing: Easing.inOut(Easing.quad), useNativeDriver: true });
    const sway = NativeAnimated.loop(NativeAnimated.sequence([to(2), to(-2)]));
    sway.start();
    return () => sway.stop();
  }, [x]);
  return (
    <NativeAnimated.View style={{ transform: [{ translateX: x }] }}>
      <ChevronLeft size={20} color="rgba(0,0,0,0.35)" strokeWidth={3} />
    </NativeAnimated.View>
  );
}

interface VoucherRowProps {
  vouchers: Voucher[];
  width: number;
  isOpen: boolean;
  opened: SharedValue<number>;
  onPress: () => void;
}

/** Goes slowly from one end to the other and back, for as long as nobody touches it. */
function VoucherRow({ vouchers, width, isOpen, opened, onPress }: VoucherRowProps) {
  const row = useAnimatedRef<Animated.ScrollView>();
  const x = useSharedValue(0);
  const direction = useSharedValue(1);
  const isHeld = useSharedValue(false);
  const cardWidth = Math.max(CARD_WIDTH, width / Math.min(vouchers.length, 3));
  const most = vouchers.length * cardWidth - width;

  const frames = useFrameCallback(({ timeSincePreviousFrame }) => {
    if (isHeld.value || opened.value < 0.9) return;
    const next = x.value + direction.value * PACE * (timeSincePreviousFrame ?? 16);
    if (next >= most) direction.value = -1;
    else if (next <= 0) direction.value = 1;
    x.value = Math.min(most, Math.max(0, next));
    scrollTo(row, x.value, 0, false);
  }, false);
  useEffect(() => {
    frames.setActive(isOpen && most > 1);
  }, [frames, isOpen, most]);

  return (
    <Animated.ScrollView
      ref={row}
      horizontal
      showsHorizontalScrollIndicator={false}
      onScrollBeginDrag={() => {
        isHeld.value = true;
      }}
      onMomentumScrollEnd={(e) => {
        if (!isHeld.value) return;
        x.value = e.nativeEvent.contentOffset.x;
        isHeld.value = false;
      }}
      contentContainerStyle={{ minWidth: width }}
    >
      {vouchers.map((v) => (
        <Pressable
          key={v.id}
          onPress={onPress}
          sound="close"
          className="h-full items-center justify-center px-3"
          style={{ width: cardWidth }}
        >
          <View
            className={`mb-2 h-11 w-11 items-center justify-center rounded-full ${isFreeShip(v) ? "bg-blue-100" : "bg-lime-100"}`}
          >
            {isFreeShip(v) ? (
              <Truck size={20} color="#2563EB" strokeWidth={2.5} />
            ) : (
              <Tag size={20} color="#65A30D" strokeWidth={2.5} />
            )}
          </View>
          <Text
            numberOfLines={1}
            className={`font-anton text-[36px] leading-[50px] ${isFreeShip(v) ? "text-blue-600" : "text-[#1A1A1A]"}`}
          >
            {worth(v)}
          </Text>
          <Text numberOfLines={1} className="text-[12px] font-bold uppercase text-[#1A1A1A]/80">
            {v.description || (isFreeShip(v) ? "Free shipping" : "Direct discount")}
          </Text>
          <Text numberOfLines={1} className="mt-0.5 text-[10px] font-black uppercase tracking-wider text-black/50">
            • Min order {formatVnd(v.minOrderValue || 0)}
          </Text>
        </Pressable>
      ))}
    </Animated.ScrollView>
  );
}
