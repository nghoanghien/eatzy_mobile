import React from "react";
import { ScrollView, Text, View } from "react-native";
import { formatVnd } from "@repo/lib";
import type { Voucher } from "@repo/types";
import { Tag, Truck } from "@repo/ui";
import { useRestaurantVouchers } from "../hooks/useRestaurantVouchers";

function VoucherChip({ voucher }: { voucher: Voucher }) {
  const isFreeship = voucher.discountType === "FREESHIP";
  const discount = isFreeship
    ? "FREESHIP"
    : voucher.discountType === "PERCENTAGE"
      ? `-${voucher.discountValue}%`
      : `-${formatVnd(voucher.discountValue || 0)}`;
  const minOrder = voucher.minOrderValue || 0;

  return (
    <View
      className="flex-row items-center gap-3 rounded-[22px] bg-white px-3 py-3 min-w-[140px]"
      style={{ boxShadow: "0 0 10px rgba(0,0,0,0.05), 0 0 4px rgba(0,0,0,0.02)" }}
    >
      <View className={`w-8 h-8 rounded-full items-center justify-center ${isFreeship ? "bg-blue-100" : "bg-lime-100"}`}>
        {isFreeship ? <Truck size={14} color="#2563EB" strokeWidth={2.5} /> : <Tag size={14} color="#4D7C0F" strokeWidth={2.5} />}
      </View>
      <View className="min-w-0">
        <Text className={`text-[16px] leading-5 tracking-tight font-anton font-bold ${isFreeship ? "text-blue-600" : "text-[#1A1A1A]"}`}>{discount}</Text>
        <Text numberOfLines={1} className="text-[9px] font-medium text-gray-400 tracking-wider">
          {minOrder > 0 ? `Min ${formatVnd(minOrder)}` : "No Min"}
        </Text>
      </View>
    </View>
  );
}

/** Horizontal voucher strip shown under the restaurant title. */
export function RestaurantVouchers({
  restaurantId,
  isOnPhoto = false,
}: {
  restaurantId: number | null;
  /** On a glass strip, over the photo of a tablet. */
  isOnPhoto?: boolean;
}) {
  const { data: vouchers = [] } = useRestaurantVouchers(restaurantId);
  if (vouchers.length === 0) return null;
  if (isOnPhoto)
    return (
      <View className="max-w-full flex-row items-center overflow-hidden rounded-[30px] border border-white/20 bg-black/45">
        <View className="py-3 pl-5 pr-1">
          <Text className="font-anton text-lg uppercase leading-[26px] text-white">Vouchers</Text>
          <Text className="text-[11px] font-medium text-white/70">Great deals</Text>
        </View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          className="shrink"
          contentContainerStyle={{ padding: 12, gap: 10 }}
        >
          {vouchers.slice(0, 6).map((v) => (
            <VoucherChip key={v.id} voucher={v} />
          ))}
        </ScrollView>
      </View>
    );

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{ paddingHorizontal: 8, paddingTop: 8, paddingBottom: 20, gap: 12 }}
    >
      {vouchers.slice(0, 6).map((v) => (
        <VoucherChip key={v.id} voucher={v} />
      ))}
    </ScrollView>
  );
}
