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
      title="Chi tiết chiến dịch"
      footer={
        <Button
          label="Chỉnh sửa"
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
        title="Lượt sử dụng"
        icon={Ticket2}
        aside={<Pill label={active ? "Đang chạy" : "Tạm dừng"} tone={active ? "green" : "gray"} />}
      >
        {voucher.discountType === DiscountType.PERCENTAGE ? (
          <View className="flex-row">
            <Figure
              label="Giảm tối đa"
              value={voucher.maxDiscountAmount ? vnd(voucher.maxDiscountAmount) : "Không giới hạn"}
            />
          </View>
        ) : null}
        <Usage {...usageOf(voucher)} />
      </Card>
      <Card title="Thời gian" icon={CalendarDays}>
        <View className="gap-2">
          {[
            ["Bắt đầu", voucher.startDate],
            ["Kết thúc", voucher.endDate],
          ].map(([label, value]) => (
            <View key={label} className="flex-row justify-between">
              <Text className="text-sm font-medium text-gray-500">{label}</Text>
              <Text className="text-sm font-bold text-gray-900">{dateTimeOf(value)}</Text>
            </View>
          ))}
        </View>
      </Card>
      <Card title={`Áp dụng: ${scopeOf(voucher).toLowerCase()}`} icon={Store}>
        {restaurants.length ? (
          <View className="flex-row flex-wrap gap-2">
            {restaurants.map(({ id, name }) => (
              <Pill key={id} label={name} tone="blue" />
            ))}
          </View>
        ) : (
          <Text className="text-sm font-medium text-gray-500">Mọi cửa hàng trên Eatzy đều dùng được mã này.</Text>
        )}
      </Card>
    </Sheet>
  );
}
