import React from "react";
import { Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  Banknote,
  ChevronRight,
  Clock,
  CreditCard,
  FileText,
  MotiView,
  Navigation,
  Package,
  ShieldCheck,
  Star,
  Store,
} from "@repo/ui";
import { ShimmerBox, useIsTablet, usePageWidth } from "@repo/app-ui";
import { useWideRestaurant } from "@/features/restaurant/components/WideRestaurant";

const CARD = "bg-white rounded-[40px] overflow-hidden border border-gray-100/50";
const CARD_SHADOW = { boxShadow: "0 4px 25px rgba(0,0,0,0.03)" };

/** Details of an order. */
export function OrderDetailShimmer() {
  return (
    <View className="gap-4 pb-20">
      <View>
        <View
          className="min-h-[160px] rounded-[36px] overflow-hidden mb-2"
          style={{ boxShadow: "0 4px 25px rgba(0,0,0,0.06)" }}
        >
          <ShimmerBox tone="dark" className="absolute inset-0" />
          <View className="flex-1 p-6 justify-between">
            <View className="flex-row justify-between items-start">
              <View className="p-2 rounded-2xl bg-white/10 border border-white/20">
                <Store size={16} color="#fff" />
              </View>
              <View className="flex-row items-center gap-1.5 bg-white/95 px-3 py-1.5 rounded-2xl">
                <Star size={16} color="#FBBF24" fill="#FBBF24" />
                <ShimmerBox tone="gray100" className="h-4 w-6 rounded" />
              </View>
            </View>
            <View className="gap-1.5">
              <Text className="text-[9px] font-black text-white/50 uppercase tracking-[1.8px]">Cửa hàng</Text>
              <ShimmerBox tone="white20" className="h-8 w-3/4 rounded" />
              <View className="flex-row items-center gap-2 pt-1">
                <View className="border-b border-white/30 pb-0.5">
                  <Text className="text-[10px] font-black text-white/80 uppercase tracking-widest">Xem cửa hàng</Text>
                </View>
                <View className="w-4 h-4 rounded-full bg-white/20 items-center justify-center">
                  <ChevronRight size={10} color="#fff" />
                </View>
              </View>
            </View>
          </View>
        </View>
        <View className="flex-row justify-center gap-2">
          <View className="h-1.5 w-6 bg-primary/30 rounded-full" />
          <View className="h-1.5 w-1.5 bg-gray-200 rounded-full" />
        </View>
      </View>

      <View className="gap-3">
        <View className={`${CARD} rounded-[28px]`} style={CARD_SHADOW}>
          <View className="px-6 py-4 border-b border-gray-50 flex-row items-center justify-between bg-gray-50/30">
            <View className="flex-row items-center gap-3">
              <Package size={20} color="#9CA3AF" />
              <Text className="text-lg text-[#1A1A1A] font-bold">Chi tiết món ăn</Text>
            </View>
            <View className="px-3 py-1.5 bg-[#1A1A1A] rounded-lg">
              <ShimmerBox tone="white20" className="h-3 w-8 rounded" />
            </View>
          </View>
          <View className="p-1">
            {[0, 1, 2].map((i) => (
              <View key={i} className="flex-row items-center justify-between p-3.5">
                <View className="flex-row items-center gap-4">
                  <View className="w-10 h-10 rounded-[14px] bg-gray-100 items-center justify-center opacity-40">
                    <View className="h-4 w-4 bg-gray-200 rounded" />
                  </View>
                  <View className="gap-1.5">
                    <ShimmerBox className="h-4 w-40 rounded" />
                    <ShimmerBox tone="gray100" className="h-2.5 w-24 rounded" />
                  </View>
                </View>
                <ShimmerBox className="h-4 w-16 rounded" />
              </View>
            ))}
          </View>
          <View className="bg-gray-50/50 p-6 gap-4 border-t border-gray-100">
            <View className="gap-3">
              {["Tạm tính", "Phí giao hàng"].map((label) => (
                <View key={label} className="flex-row justify-between items-center">
                  <Text className="text-sm font-medium text-gray-500">{label}</Text>
                  <ShimmerBox tone="gray100" className="h-4 w-16 rounded" />
                </View>
              ))}
            </View>
            <View className="h-px bg-gray-200/50" />
            <View className="flex-row justify-between items-center">
              <Text className="font-bold text-[#1A1A1A] text-base">Tổng thanh toán</Text>
              <View className="h-10 w-32 bg-primary/5 rounded-xl border border-primary/10" />
            </View>
          </View>
        </View>

        <View className={CARD} style={CARD_SHADOW}>
          <CardTitle icon={<Navigation size={20} color="#9CA3AF" />} title="Lộ trình giao hàng" />
          <View className="p-6">
            <Stop color="#A3E635" ring="#ECFCCB" fill="#F7FEE7">
              <Text className="text-[10px] font-black text-lime-600 uppercase tracking-widest">Lấy hàng tại</Text>
              <ShimmerBox tone="gray100" className="h-4 w-1/3 rounded" />
              <ShimmerBox tone="gray100" className="h-3 w-1/2 rounded" />
            </Stop>
            <View className="h-6" />
            <Stop color="#F87171" ring="#FEE2E2" fill="#FEF2F2">
              <Text className="text-[10px] font-black text-red-500 uppercase tracking-widest">Giao hàng đến</Text>
              <Text className="font-bold text-[#1A1A1A] text-sm uppercase tracking-tight">Vị trí của bạn</Text>
              <ShimmerBox tone="gray100" className="h-3 w-3/4 rounded" />
            </Stop>
          </View>
        </View>

        <View className={CARD} style={CARD_SHADOW}>
          <CardTitle icon={<FileText size={20} color="#9CA3AF" />} title="Thông tin thanh toán" />
          <View className="p-6 gap-4">
            <View className="flex-row justify-between items-center">
              <View className="flex-row items-center gap-3">
                <CreditCard size={16} color="#D1D5DB" />
                <Text className="text-sm text-gray-500 font-medium">Phương thức</Text>
              </View>
              <ShimmerBox tone="gray100" className="h-6 w-16 rounded-lg" />
            </View>
            <View className="flex-row justify-between items-center">
              <View className="flex-row items-center gap-3">
                <Clock size={16} color="#D1D5DB" />
                <Text className="text-sm text-gray-500 font-medium">Đặt lúc</Text>
              </View>
              <ShimmerBox tone="gray100" className="h-4 w-24 rounded" />
            </View>
            <View className="pt-3 border-t border-gray-50 flex-row justify-between items-center">
              <View className="flex-row items-center gap-3">
                <Banknote size={16} color="#D1D5DB" />
                <Text className="text-[10px] font-black uppercase tracking-widest text-gray-400">Status</Text>
              </View>
              <View className="px-3 py-1 rounded-full bg-gray-50 border border-gray-100">
                <Text className="text-[10px] font-bold text-gray-400 uppercase">Trạng thái</Text>
              </View>
            </View>
          </View>
        </View>
      </View>

      <View className="bg-lime-50 border border-lime-100/50 p-4 rounded-[24px] flex-row items-center gap-3">
        <View className="w-8 h-8 rounded-full bg-lime-100 items-center justify-center">
          <ShieldCheck size={16} color="#D9F99D" />
        </View>
        <View className="h-3 w-48 bg-lime-100/30 rounded" />
      </View>
    </View>
  );
}

function CardTitle({ icon, title }: { icon: React.ReactNode; title: string }) {
  return (
    <View className="px-6 pt-6 pb-2 border-b border-gray-50 flex-row items-center gap-2.5 bg-gray-50/30">
      {icon}
      <Text className="font-bold text-base text-[#1A1A1A]">{title}</Text>
    </View>
  );
}

interface StopProps {
  color: string;
  ring: string;
  fill: string;
  children: React.ReactNode;
}

function Stop({ color, ring, fill, children }: StopProps) {
  return (
    <View className="flex-row items-start gap-5">
      <View
        className="w-8 h-8 rounded-full items-center justify-center border-2 border-white"
        style={{ backgroundColor: fill, boxShadow: `0 0 0 1px ${ring}` }}
      >
        <View className="w-2 h-2 rounded-full" style={{ backgroundColor: color }} />
      </View>
      <View className="flex-1 gap-2">{children}</View>
    </View>
  );
}

/** Restaurant page. */
export function RestaurantDetailShimmer() {
  return useIsTablet() ? <WideRestaurantShimmer /> : <PhoneRestaurantShimmer />;
}

/** The two columns of a tablet. */
function WideRestaurantShimmer() {
  const { top, side, gap, left, right, isBroad, columns } = useWideRestaurant();
  return (
    <View
      className="flex-1 flex-row overflow-hidden bg-[#F7F7F7]"
      style={{ paddingTop: top, paddingHorizontal: side, gap }}
    >
      <View className="gap-5 pt-1" style={{ width: left }}>
        <ShimmerBox className="h-11 w-11 rounded-full" />
        <View className="gap-3">
          <ShimmerBox className="h-12 w-full rounded-2xl" />
          <ShimmerBox className="h-12 w-2/3 rounded-2xl" />
        </View>
        <View className="gap-2">
          <ShimmerBox tone="gray100" className="h-4 w-full rounded" />
          <ShimmerBox tone="gray100" className="h-4 w-5/6 rounded" />
        </View>
        <ShimmerBox tone="gray100" className="h-5 w-3/4 rounded" />
        <View className="flex-row gap-4 border-y border-gray-200 py-4">
          <ShimmerBox className="h-10 flex-1 rounded-xl" />
          <ShimmerBox className="h-10 flex-1 rounded-xl" />
        </View>
        <ShimmerBox className="w-full rounded-[36px]" style={{ aspectRatio: isBroad ? 16 / 11 : 1 }} />
      </View>
      <View className="flex-1">
        <ShimmerBox className="mb-3 w-full rounded-[40px]" style={{ aspectRatio: 16 / 8 }} />
        <View className="flex-row gap-8 overflow-hidden border-b-2 border-gray-200 px-2 py-4">
          {[0, 1, 2, 3].map((i) => (
            <ShimmerBox key={i} className="h-8 w-28 rounded-lg" />
          ))}
        </View>
        <ShimmerBox className="my-6 h-7 w-40 self-center rounded-lg" />
        <View className="flex-row flex-wrap" style={{ gap: 16 }}>
          {Array.from({ length: 2 * columns }, (_, i) => (
            <ShimmerBox
              key={i}
              className="rounded-[34px]"
              style={{ width: (right - (columns - 1) * 16) / columns, aspectRatio: 4 / 5 }}
            />
          ))}
        </View>
      </View>
    </View>
  );
}

function PhoneRestaurantShimmer() {
  const width = usePageWidth();
  const columns = 2;
  const { top } = useSafeAreaInsets();
  return (
    <View className="flex-1 bg-[#F7F7F7] overflow-hidden">
      <ShimmerBox className="absolute top-0 left-0 right-0" style={{ height: 150 + top }} />
      <View className="px-4" style={{ paddingTop: 60 + top }}>
        <View className="flex-row gap-4 items-start">
          <ShimmerBox className="w-[120px] h-[120px] rounded-[32px]" />
          <View className="flex-1">
            <ShimmerBox className="h-8 w-3/4 rounded-lg mb-3" />
            <View className="flex-row gap-2 mb-3">
              {[0, 1, 2].map((i) => (
                <ShimmerBox key={i} tone="gray100" className="h-5 w-12 rounded-full" />
              ))}
            </View>
            <View className="gap-2 mb-4">
              <ShimmerBox tone="gray100" className="h-4 w-full rounded" />
              <ShimmerBox tone="gray100" className="h-4 w-5/6 rounded" />
            </View>
          </View>
        </View>
      </View>
      <View className="px-4 pt-6">
        <View className="mb-6 flex-row gap-4 py-4 border-b-2 border-gray-200 overflow-hidden">
          {[0, 1, 2, 3, 4].map((i) => (
            <ShimmerBox key={i} className="h-8 w-20 rounded" />
          ))}
        </View>
        <View className="flex-row justify-between items-center mb-4">
          <ShimmerBox className="h-6 w-32 rounded" />
          <ShimmerBox tone="gray100" className="h-6 w-16 rounded-full" />
        </View>
        <View className="flex-row flex-wrap gap-3">
          {Array.from({ length: 2 * columns }, (_, i) => (
            <View
              key={i}
              className="bg-white rounded-[28px] overflow-hidden border border-gray-100 h-[260px]"
              style={{ width: (width - 32 - (columns - 1) * 12) / columns, boxShadow: "0 1px 2px rgba(0,0,0,0.05)" }}
            >
              <ShimmerBox style={{ aspectRatio: 4 / 3 }} />
              <View className="p-3 flex-1">
                <ShimmerBox className="h-4 w-3/4 rounded mb-2" />
                <ShimmerBox tone="gray100" className="h-3 w-full rounded mb-4" />
                <View className="mt-auto pt-3 border-t border-gray-50 flex-row justify-between">
                  <ShimmerBox className="h-5 w-16 rounded" />
                  <ShimmerBox tone="gray100" className="h-4 w-12 rounded" />
                </View>
              </View>
            </View>
          ))}
        </View>
      </View>
    </View>
  );
}

/** The cards of the checkout page, while it slides in. */
export function CheckoutShimmer() {
  return (
    <View className="gap-3">
      {[142, 196, 210].map((height) => (
        <View
          key={height}
          className="bg-white rounded-[28px] border border-gray-100/50 px-6 py-5 gap-6"
          style={{ height }}
        >
          <ShimmerBox tone="gray100" className="h-5 w-40 rounded-lg" />
          <View className="flex-row items-center gap-3">
            <ShimmerBox tone="gray100" className="w-10 h-10 rounded-2xl" />
            <ShimmerBox tone="gray100" className="h-4 flex-1 rounded" />
          </View>
        </View>
      ))}
    </View>
  );
}

/** Row of the wallet. */
export function TransactionRowShimmer({ index }: { index: number }) {
  return (
    <MotiView
      from={{ opacity: 0, translateY: 10 }}
      animate={{ opacity: 1, translateY: 0 }}
      transition={{ type: "timing", duration: 400, delay: index * 50 }}
      className="flex-row items-center gap-3 py-4 px-1"
    >
      <ShimmerBox className="w-10 h-10 rounded-2xl border border-slate-100" />
      <View className="flex-1 gap-2">
        <ShimmerBox className="h-[18px] w-40 max-w-full rounded-lg" />
        <ShimmerBox tone="gray100" className="h-3 w-24 rounded-lg" />
        <ShimmerBox tone="gray100" className="h-2.5 w-20 rounded-lg opacity-60" />
      </View>
      <View className="items-end gap-2">
        <ShimmerBox className="h-5 w-24 rounded-lg" />
        <ShimmerBox tone="gray100" className="h-3 w-16 rounded-lg" />
      </View>
    </MotiView>
  );
}
