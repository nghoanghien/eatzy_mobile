import React from "react";
import { Text, View } from "react-native";
import { ShimmerBox } from "@repo/app-ui";
import type { Voucher } from "@repo/types";
import { CalendarDays, Copy, Pressable, Store } from "@repo/ui";
import { MICRO, copy } from "@/components/Details";
import { Pill } from "@/components/Pill";
import { Fact, MoreButton, cardStyles } from "@/components/RowCard";
import { dateOf } from "@/shared/format";
import { discountOf, minOrderOf, scopeOf, usageOf } from "./voucher";

interface VoucherCardProps {
  voucher: Voucher;
  onPress: (voucher: Voucher) => void;
  onMore: (voucher: Voucher) => void;
}

export const VoucherCard = React.memo(function VoucherCard({ voucher, onPress, onMore }: VoucherCardProps) {
  const { code, active, startDate, endDate } = voucher;
  return (
    <Pressable
      onPress={() => onPress(voucher)}
      accessibilityRole="button"
      accessibilityLabel={`Chiến dịch ${code}`}
      className="rounded-[36px] border border-gray-50/50 bg-white p-4 active:scale-[0.98]"
      style={cardStyles.card}
    >
      <View className="flex-row items-center justify-between gap-3">
        <Pressable
          onPress={() => void copy(code, "mã")}
          hitSlop={6}
          accessibilityLabel={`Sao chép mã ${code}`}
          className="shrink flex-row items-center gap-2 rounded-2xl border border-dashed border-lime-500 bg-lime-50 px-3.5 py-1.5 active:scale-95"
        >
          <Text
            numberOfLines={1}
            className="shrink font-anton text-lg font-bold leading-[28px] tracking-tight text-lime-800"
          >
            {code}
          </Text>
          <Copy size={14} color="#4D7C0F" />
        </Pressable>
        <MoreButton of={code} onPress={() => onMore(voucher)} />
      </View>
      <View className="mt-3 gap-2">
        <Fact icon={Store} text={`${scopeOf(voucher)} · ${minOrderOf(voucher.minOrderValue)}`} />
        <Fact icon={CalendarDays} text={`${dateOf(startDate)} đến ${dateOf(endDate)}`} />
      </View>
      <Usage {...usageOf(voucher)} />
      <View className="mt-3 flex-row items-end justify-between gap-3 border-t border-gray-100/80 pt-3">
        <Pill label={active ? "Đang chạy" : "Tạm dừng"} tone={active ? "green" : "gray"} />
        <View className="shrink items-end">
          <Text className={MICRO}>Ưu đãi</Text>
          <Text numberOfLines={1} className="font-anton text-lg font-bold leading-[27px] text-lime-600">
            {discountOf(voucher)}
          </Text>
        </View>
      </View>
    </Pressable>
  );
});

export function Usage({ share, text }: { share: number; text: string }) {
  return (
    <View className="mt-3">
      <View className="flex-row items-center justify-between">
        <Text className={MICRO}>Đã dùng</Text>
        <Text className="text-xs font-bold text-[#1A1A1A]">{text}</Text>
      </View>
      <View className="mt-1.5 h-2 overflow-hidden rounded-full bg-gray-100">
        <View className="h-full rounded-full bg-lime-500" style={{ width: `${share * 100}%` }} />
      </View>
    </View>
  );
}

/** The shape of the card above, while it is loading. */
export function VoucherShimmer() {
  return (
    <View className="rounded-[36px] border border-gray-50/50 bg-white p-4" style={cardStyles.card}>
      <View className="flex-row items-center justify-between">
        <ShimmerBox tone="gray100" className="h-10 w-40 rounded-2xl" />
        <View className="h-10 w-10 rounded-full bg-gray-50" />
      </View>
      <View className="mt-3 gap-2">
        {["w-52", "w-44"].map((width) => (
          <View key={width} className="flex-row items-center gap-2">
            <View className="h-6 w-6 rounded-full bg-gray-50" />
            <ShimmerBox tone="gray100" className={`h-3 rounded-md ${width}`} />
          </View>
        ))}
      </View>
      <ShimmerBox tone="gray100" className="mt-5 h-2 rounded-full" />
      <View className="mt-3 flex-row items-end justify-between border-t border-gray-100/60 pt-3">
        <ShimmerBox tone="gray100" className="h-6 w-20 rounded-full" />
        <View className="items-end gap-2">
          <View className="h-2 w-12 rounded-full bg-gray-50" />
          <ShimmerBox tone="gray100" className="h-6 w-24 rounded-lg" />
        </View>
      </View>
    </View>
  );
}
