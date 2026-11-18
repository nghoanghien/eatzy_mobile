import React from "react";
import { Text, View } from "react-native";
import type { Voucher } from "@repo/types";
import { CalendarDays, Copy, MoreVertical, Pressable, ReceiptText, Store } from "@repo/ui";
import { copy } from "@/components/Details";
import { Pill } from "@/components/Pill";
import { dateOf } from "@/shared/format";
import { discountOf, minOrderOf, scopeOf, usageOf } from "./voucher";

interface VoucherCardProps {
  voucher: Voucher;
  onPress: (voucher: Voucher) => void;
  onMore: (voucher: Voucher) => void;
}

export const VoucherCard = React.memo(function VoucherCard({ voucher, onPress, onMore }: VoucherCardProps) {
  const { code, description, active, startDate, endDate } = voucher;
  const usage = usageOf(voucher);
  return (
    <Pressable
      onPress={() => onPress(voucher)}
      accessibilityRole="button"
      accessibilityLabel={`Chiến dịch ${code}`}
      className="rounded-[32px] bg-white p-4 active:scale-[0.98]"
      style={{ boxShadow: "0 1px 3px rgba(0,0,0,0.04)" }}
    >
      <View className="flex-row items-center gap-3">
        <Pressable
          onPress={() => void copy(code, "mã")}
          hitSlop={6}
          accessibilityLabel={`Sao chép mã ${code}`}
          className="shrink flex-row items-center gap-2 rounded-2xl border border-dashed border-lime-500 bg-lime-50 px-3.5 py-2 active:scale-95"
        >
          <Text numberOfLines={1} className="shrink font-anton text-[17px] leading-[26px] text-lime-800">
            {code}
          </Text>
          <Copy size={14} color="#4D7C0F" />
        </Pressable>
        <View className="flex-1" />
        <Text className="font-anton text-[19px] leading-[28px] text-[#1A1A1A]">{discountOf(voucher)}</Text>
        <Pressable
          onPress={() => onMore(voucher)}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={`Thao tác với ${code}`}
          className="h-10 w-10 items-center justify-center rounded-2xl bg-gray-50 active:scale-90"
        >
          <MoreVertical size={18} color="#6B7280" />
        </Pressable>
      </View>
      {description ? (
        <Text numberOfLines={2} className="mt-3 text-sm font-medium leading-5 text-gray-600">
          {description}
        </Text>
      ) : null}
      <View className="mt-3 flex-row flex-wrap gap-2">
        <Pill label={active ? "Đang chạy" : "Tạm dừng"} tone={active ? "green" : "gray"} />
        <Pill label={scopeOf(voucher)} tone="blue" icon={Store} />
      </View>
      <View className="mt-3 gap-1.5">
        {[
          { icon: ReceiptText, text: minOrderOf(voucher.minOrderValue) },
          { icon: CalendarDays, text: `${dateOf(startDate)} đến ${dateOf(endDate)}` },
        ].map(({ icon: Icon, text }) => (
          <View key={text} className="flex-row items-center gap-2">
            <Icon size={13} color="#9CA3AF" />
            <Text className="text-[13px] font-medium text-gray-500">{text}</Text>
          </View>
        ))}
      </View>
      <Usage {...usage} />
    </Pressable>
  );
});

export function Usage({ share, text }: { share: number; text: string }) {
  return (
    <View className="mt-3 rounded-[20px] bg-gray-50 px-4 py-3">
      <View className="flex-row justify-between">
        <Text className="text-[11px] font-semibold text-gray-400">Đã dùng</Text>
        <Text className="text-xs font-bold text-gray-900">{text}</Text>
      </View>
      <View className="mt-2 h-1.5 overflow-hidden rounded-full bg-gray-200">
        <View className="h-full rounded-full bg-lime-500" style={{ width: `${share * 100}%` }} />
      </View>
    </View>
  );
}
