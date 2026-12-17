import React from "react";
import { Text, View } from "react-native";
import type { Voucher } from "@repo/types";
import { count, dateOf } from "@repo/app-ui/kit";
import { discountOf, minOrderOf } from "./voucher";

type TicketProps = Pick<
  Voucher,
  | "code"
  | "description"
  | "discountType"
  | "discountValue"
  | "minOrderValue"
  | "endDate"
  | "totalQuantity"
  | "usageLimitPerUser"
>;

/** A campaign as a ticket: what a customer will see of it. */
export function Ticket({ isTall, ...voucher }: TicketProps & { isTall?: boolean }) {
  return (
    <View className={`overflow-hidden rounded-[32px] bg-[#1A1A1A] ${isTall ? "grow justify-between" : ""}`}>
      <View className="p-6">
        <Text className="text-[13px] font-bold text-lime-400">{discountOf(voucher)}</Text>
        <Text
          numberOfLines={1}
          adjustsFontSizeToFit
          className="mt-1 font-anton text-[34px] font-bold uppercase leading-[48px] tracking-tight text-white"
        >
          {voucher.code || "YOUR CODE"}
        </Text>
        <Text numberOfLines={2} className="text-[13px] font-medium leading-5 text-white/60">
          {voucher.description || "No description yet"}
        </Text>
      </View>
      <View className="flex-row items-center">
        <View className="-ml-3 h-6 w-6 rounded-full bg-[#F8F9FA]" />
        <View className="mx-2 flex-1 border-t border-dashed border-white/25" />
        <View className="-mr-3 h-6 w-6 rounded-full bg-[#F8F9FA]" />
      </View>
      <View className="flex-row flex-wrap gap-y-4 p-6 pt-4">
        {[
          ["Condition", minOrderOf(voucher.minOrderValue)],
          ["Quantity", count(voucher.totalQuantity || 0, "use")],
          ["Per customer", count(voucher.usageLimitPerUser || 1, "use")],
          ["Expires", dateOf(voucher.endDate)],
        ].map(([label, value]) => (
          <View key={label} className="w-1/2 pr-3">
            <Text className="text-[10px] font-bold uppercase tracking-wider text-white/45">{label}</Text>
            <Text className="mt-0.5 text-[13px] font-bold text-white">{value}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}
