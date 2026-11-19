import React from "react";
import type { ResCustomerProfileDTO } from "@repo/types";
import { MapPin, Phone } from "@repo/ui";
import { Avatar } from "@/components/Avatar";
import { Pill } from "@/components/Pill";
import { RowCard } from "@/components/RowCard";
import { dateOf } from "@/shared/format";
import { accountState } from "@/shared/labels";

interface CustomerCardProps {
  customer: ResCustomerProfileDTO;
  onPress: (customer: ResCustomerProfileDTO) => void;
  onMore: (customer: ResCustomerProfileDTO) => void;
}

export const CustomerCard = React.memo(function CustomerCard({ customer, onPress, onMore }: CustomerCardProps) {
  const { id, user, hometown, createdAt } = customer;
  return (
    <RowCard
      picture={<Avatar name={user.name} uri={user.avatar} size={44} radius={16} />}
      eyebrow={`Khách hàng #${id}`}
      title={user.name}
      facts={[
        { icon: Phone, text: user.phoneNumber || "Chưa có số điện thoại" },
        { icon: MapPin, text: hometown || "Chưa có quê quán" },
      ]}
      pill={<Pill {...accountState(user.isActive)} />}
      figures={createdAt ? [{ label: "Tham gia", value: dateOf(createdAt) }] : []}
      onPress={() => onPress(customer)}
      onMore={() => onMore(customer)}
    />
  );
});
