import React from "react";
import { Text, View } from "react-native";
import { ShimmerBox } from "@repo/app-ui";
import type { Voucher } from "@repo/types";
import { CalendarDays, Pressable, Store } from "@repo/ui";
import { MICRO } from "@/components/Details";
import { CARD_SHADOW, CardFrame, MoreButton } from "@/components/RowCard";
import { dateOf } from "@/shared/format";
import { discountParts, minOrderOf, scopeOf, usageOf } from "./voucher";

const HEIGHT = 116;
const STUB = "w-28 items-center justify-center";

interface VoucherCardProps {
  voucher: Voucher;
  onPress: (voucher: Voucher) => void;
  onMore: (voucher: Voucher) => void;
}

/** A coupon: what it gives on the stub, the campaign next to it. Low, so that many fit on the screen. */
export const VoucherCard = React.memo(function VoucherCard({ voucher, onPress, onMore }: VoucherCardProps) {
  const { code, active, startDate, endDate } = voucher;
  const [big, small] = discountParts(voucher);
  const { share, text } = usageOf(voucher);
  return (
    <Pressable
      onPress={() => onPress(voucher)}
      accessibilityRole="button"
      accessibilityLabel={`Campaign ${code}`}
      className="relative w-full flex-row overflow-hidden rounded-[30px] bg-white active:scale-[0.98]"
      style={[CARD_SHADOW, { height: HEIGHT }]}
    >
      <View className={`${STUB} ${active ? "bg-lime-100" : "bg-gray-100"}`}>
        <Text
          numberOfLines={1}
          className={`font-anton text-[26px] font-bold leading-[36px] ${active ? "text-lime-800" : "text-gray-500"}`}
        >
          {big}
        </Text>
        <Text
          className={`text-[10px] font-bold uppercase tracking-widest ${active ? "text-lime-700" : "text-gray-400"}`}
        >
          {small}
        </Text>
        <View className="mt-2 flex-row items-center gap-1 rounded-full bg-white/90 px-2 py-0.5">
          <View className={`h-1.5 w-1.5 rounded-full ${active ? "bg-lime-600" : "bg-gray-400"}`} />
          <Text className="text-[10px] font-bold text-gray-700">{active ? "Active" : "Paused"}</Text>
        </View>
      </View>
      <Perforation />

      <View className="min-w-0 flex-1 justify-between py-3 pl-4 pr-3.5">
        <View className="flex-row items-center justify-between gap-2">
          <Text numberOfLines={1} className="flex-1 font-anton text-lg font-semibold leading-[28px] text-gray-800">
            {code}
          </Text>
          <MoreButton of={code} onPress={() => onMore(voucher)} />
        </View>
        <View className="gap-1">
          <Line icon={Store} text={`${scopeOf(voucher)} · ${minOrderOf(voucher.minOrderValue)}`} />
          <Line icon={CalendarDays} text={`${dateOf(startDate)} - ${dateOf(endDate)}`} />
        </View>
        <View className="flex-row items-center gap-2.5">
          <Bar share={share} className="h-1.5 flex-1" />
          <Text className="text-[10px] font-bold text-gray-500">{text}</Text>
        </View>
      </View>
    </Pressable>
  );
});

const Line = ({ icon: Icon, text }: { icon: typeof Store; text: string }) => (
  <View className="flex-row items-center gap-1.5">
    <Icon size={11} color="#9CA3AF" />
    <Text numberOfLines={1} className="flex-1 text-[11px] font-medium text-gray-500">
      {text}
    </Text>
  </View>
);

const Bar = ({ share, className }: { share: number; className: string }) => (
  <View className={`overflow-hidden rounded-full bg-gray-100 ${className}`}>
    <View className="h-full rounded-full bg-lime-500" style={{ width: `${share * 100}%` }} />
  </View>
);

/** Where the stub is torn off: two notches in the colour of the page, and dashes between them. */
const Perforation = () => (
  <View className="absolute bottom-0 left-28 top-0 z-10 w-0 items-center" pointerEvents="none">
    <View className="-mt-2 h-4 w-4 rounded-full bg-[#F7F7F7]" />
    <View className="my-1 flex-1 border-l border-dashed border-gray-300" />
    <View className="-mb-2 h-4 w-4 rounded-full bg-[#F7F7F7]" />
  </View>
);

export function Usage({ share, text }: { share: number; text: string }) {
  return (
    <View className="mt-3">
      <View className="flex-row items-center justify-between">
        <Text className={MICRO}>Used</Text>
        <Text className="text-xs font-bold text-[#1A1A1A]">{text}</Text>
      </View>
      <Bar share={share} className="mt-1.5 h-2" />
    </View>
  );
}

/** The shape of the card above, while it is loading. */
export function VoucherShimmer() {
  return (
    <CardFrame height={HEIGHT}>
      <View className={`${STUB} gap-2 bg-gray-50`}>
        <ShimmerBox className="h-7 w-14 rounded-lg" />
        <View className="h-2 w-8 rounded-full bg-gray-200" />
        <View className="h-4 w-14 rounded-full bg-white" />
      </View>
      <Perforation />
      <View className="flex-1 justify-between py-3 pl-4 pr-3.5">
        <View className="flex-row items-center justify-between">
          <ShimmerBox tone="gray100" className="h-5 w-28 rounded-md" />
          <View className="h-9 w-9 rounded-2xl bg-gray-100/80" />
        </View>
        <View className="gap-2">
          <ShimmerBox tone="gray100" className="h-2.5 w-44 rounded-md" />
          <ShimmerBox tone="gray100" className="h-2.5 w-36 rounded-md" />
        </View>
        <ShimmerBox tone="gray100" className="h-1.5 rounded-full" />
      </View>
    </CardFrame>
  );
}
