import React from "react";
import { Text, View } from "react-native";
import type { ResCustomerProfileDTO } from "@repo/types";
import { Cake, CalendarDays, Mail, MapPin, Pencil, Phone, ShieldCheck } from "@repo/ui";
import { Avatar } from "@/components/Avatar";
import { Button } from "@/components/Button";
import { Card, Figure, InfoRow, Note } from "@/components/Details";
import { Pill } from "@/components/Pill";
import { Sheet, type SheetState } from "@/components/Sheet";
import { dateOf } from "@/shared/format";
import { accountState } from "@/shared/labels";

interface CustomerDetailsProps {
  sheet: SheetState;
  customer: ResCustomerProfileDTO | null;
  onEdit: (customer: ResCustomerProfileDTO) => void;
}

export function CustomerDetails({ sheet, customer, onEdit }: CustomerDetailsProps) {
  if (!customer) return null;
  const { user } = customer;
  return (
    <Sheet
      sheet={sheet}
      title="Hồ sơ khách hàng"
      note={`Mã #${customer.id}`}
      footer={
        <>
          <Button look="plain" label="Đóng" onPress={sheet.close} />
          <Button
            label="Chỉnh sửa"
            icon={Pencil}
            onPress={() => {
              sheet.close();
              onEdit(customer);
            }}
          />
        </>
      }
    >
      <View className="items-center rounded-[28px] bg-white p-6">
        <Avatar name={user.name} uri={user.avatar} size={96} radius={34} />
        <Text className="mb-2 mt-3 text-center font-anton text-2xl leading-[34px] text-[#1A1A1A]">{user.name}</Text>
        <Pill {...accountState(user.isActive)} />
      </View>
      <Card title="Hoạt động">
        {/* The backend does not send these yet, and the web shows the same */}
        <View className="flex-row gap-3">
          <Figure label="Đơn hàng" value="--" />
          <Figure label="Đã chi" value="--" />
          <Figure label="Đánh giá" value="--" />
        </View>
      </Card>
      <Card title="Liên hệ">
        <InfoRow icon={Phone} label="Số điện thoại" value={user.phoneNumber} canCopy />
        <InfoRow icon={Mail} label="Email" value={user.email} canCopy />
      </Card>
      <Card title="Thông tin cá nhân">
        <InfoRow icon={Cake} label="Ngày sinh" value={dateOf(customer.date_of_birth)} />
        <InfoRow icon={MapPin} label="Quê quán" value={customer.hometown ?? ""} />
        <InfoRow icon={CalendarDays} label="Thành viên từ" value={dateOf(customer.createdAt)} />
      </Card>
      <Note icon={ShieldCheck}>
        Thông tin cá nhân của khách được bảo vệ. Chỉ dùng cho việc hỗ trợ và vận hành, không chia sẻ ra ngoài.
      </Note>
    </Sheet>
  );
}
