import React from "react";
import { Text, View } from "react-native";
import { DiscountType, type Voucher } from "@repo/types";
import { CalendarDays, Pencil, Store, Ticket as Ticket2 } from "@repo/ui";
import { Button } from "@/components/Button";
import { Card, Figure } from "@/components/Details";
import { Pill } from "@/components/Pill";
import { Sheet, type SheetState } from "@/components/Sheet";
import { dateTimeOf, vnd } from "@/shared/format";
import { Ticket } from "./Ticket";
import { Usage } from "./VoucherCard";
import { scopeOf, usageOf } from "./voucher";

interface VoucherDetailsProps {
  sheet: SheetState;
  voucher: Voucher | null;
  onEdit: (voucher: Voucher) => void;
}

export function VoucherDetails({ sheet, voucher, onEdit }: VoucherDetailsProps) {
  if (!voucher) return null;
  const { active, restaurants = [] } = voucher;
  return (
    <Sheet
      sheet={sheet}
      title="Campaign Details"
      footer={
        <Button
          label="Edit"
          icon={Pencil}
          onPress={() => {
            sheet.close();
            onEdit(voucher);
          }}
        />
      }
    >
      <Ticket {...voucher} />
      <Card
        title="Usage"
        icon={Ticket2}
        aside={<Pill label={active ? "Active" : "Paused"} tone={active ? "green" : "gray"} />}
      >
        {voucher.discountType === DiscountType.PERCENTAGE ? (
          <View className="flex-row">
            <Figure
              label="Maximum discount"
              value={voucher.maxDiscountAmount ? vnd(voucher.maxDiscountAmount) : "No limit"}
            />
          </View>
        ) : null}
        <Usage {...usageOf(voucher)} />
      </Card>
      <Card title="Time" icon={CalendarDays}>
        <View className="gap-2">
          {[
            ["Start", voucher.startDate],
            ["End", voucher.endDate],
          ].map(([label, value]) => (
            <View key={label} className="flex-row justify-between">
              <Text className="text-sm font-medium text-gray-500">{label}</Text>
              <Text className="text-sm font-bold text-gray-900">{dateTimeOf(value)}</Text>
            </View>
          ))}
        </View>
      </Card>
      <Card title={`Valid at ${scopeOf(voucher).toLowerCase()}`} icon={Store}>
        {restaurants.length ? (
          <View className="flex-row flex-wrap gap-2">
            {restaurants.map(({ id, name }) => (
              <Pill key={id} label={name} tone="blue" />
            ))}
          </View>
        ) : (
          <Text className="text-sm font-medium text-gray-500">Every store on Eatzy accepts this code.</Text>
        )}
      </Card>
    </Sheet>
  );
}
