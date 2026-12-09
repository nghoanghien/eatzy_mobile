import React from "react";
import { Text, View } from "react-native";
import type { Voucher } from "@repo/types";
import { Lines, Pill, dateOf, type TableColumn } from "@repo/app-ui/kit";
import { discountParts, minOrderOf, scopeOf, usageOf } from "./voucher";
import { Bar } from "./VoucherCard";

/** For a tablet. */
export const VOUCHER_COLUMNS: TableColumn<Voucher>[] = [
  {
    id: "campaign",
    label: "Campaign",
    flex: 2.5,
    shape: "who",
    cell: (voucher) => {
      const [big, small] = discountParts(voucher);
      const { active, code, description } = voucher;
      return (
        <View className="flex-row items-center gap-3">
          <View
            className={`h-12 w-[62px] items-center justify-center rounded-2xl ${active ? "bg-lime-100" : "bg-gray-100"}`}
          >
            <Text
              numberOfLines={1}
              className={`font-anton text-base font-bold leading-[22px] ${active ? "text-lime-800" : "text-gray-500"}`}
            >
              {big}
            </Text>
            <Text className={`text-[9px] font-bold leading-[11px] ${active ? "text-lime-700" : "text-gray-400"}`}>
              {small}
            </Text>
          </View>
          <View className="min-w-0 flex-1">
            <Lines title={code} note={description} />
          </View>
        </View>
      );
    },
  },
  {
    id: "terms",
    label: "Valid for",
    flex: 1.4,
    cell: (voucher) => <Lines title={scopeOf(voucher)} note={minOrderOf(voucher.minOrderValue)} />,
  },
  {
    id: "used",
    label: "Used",
    flex: 1.2,
    cell: (voucher) => {
      const { share, text } = usageOf(voucher);
      return (
        <View className="w-full max-w-[150px] gap-2">
          <Text numberOfLines={1} className="text-[13px] font-bold tracking-tight text-[#1A1A1A]">
            {text}
          </Text>
          <Bar share={share} className="h-1.5" />
        </View>
      );
    },
  },
  {
    id: "period",
    label: "Period",
    flex: 1.1,
    isExtra: true,
    cell: ({ startDate, endDate }) => <Lines title={dateOf(startDate)} note={`to ${dateOf(endDate)}`} />,
  },
  {
    id: "status",
    label: "Status",
    flex: 0.95,
    shape: "pill",
    cell: ({ active }) => <Pill label={active ? "Active" : "Paused"} tone={active ? "green" : "gray"} />,
  },
];
