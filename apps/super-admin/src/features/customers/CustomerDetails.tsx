import React from "react";
import { Text, View } from "react-native";
import type { ResCustomerProfileDTO } from "@repo/types";
import { Cake, CalendarDays, Mail, MapPin, Pencil, Phone, ShieldCheck, User } from "@repo/ui";
import { Avatar } from "@/components/Avatar";
import { Button } from "@/components/Button";
import { Card, InfoRow, Note } from "@/components/Details";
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
      title="Customer Profile"
      footer={
        <Button
          label="Edit"
          icon={Pencil}
          onPress={() => {
            sheet.close();
            onEdit(customer);
          }}
        />
      }
    >
      <View className="items-center rounded-[32px] border border-gray-100/50 bg-white p-6">
        <Avatar name={user.name} uri={user.avatar} size={88} radius={44} />
        <Text className="mb-2 mt-3 text-center font-anton text-2xl font-bold leading-[34px] text-[#1A1A1A]">
          {user.name}
        </Text>
        <View>
          <Pill {...accountState(user.isActive)} />
        </View>
      </View>
      <Card title="Contact" icon={Phone}>
        <InfoRow icon={Phone} label="Phone number" value={user.phoneNumber} canCopy />
        <InfoRow icon={Mail} label="Email" value={user.email} canCopy />
      </Card>
      <Card title="Personal Info" icon={User}>
        <InfoRow icon={Cake} label="Date of birth" value={dateOf(customer.date_of_birth)} />
        <InfoRow icon={MapPin} label="Hometown" value={customer.hometown ?? ""} />
        <InfoRow icon={CalendarDays} label="Member since" value={dateOf(customer.createdAt)} />
      </Card>
      <Note icon={ShieldCheck}>Customer data is protected. Use it for support and operations only.</Note>
    </Sheet>
  );
}
