import React from "react";
import type { ResCustomerProfileDTO } from "@repo/types";
import { Mail, MapPin, Phone } from "@repo/ui";
import { Avatar } from "@/components/Avatar";
import { Pill } from "@/components/Pill";
import { RowCard } from "@/components/RowCard";
import { accountState } from "@/shared/labels";

interface CustomerCardProps {
  customer: ResCustomerProfileDTO;
  onPress: (customer: ResCustomerProfileDTO) => void;
  onMore: (customer: ResCustomerProfileDTO) => void;
}

export const CustomerCard = React.memo(function CustomerCard({ customer, onPress, onMore }: CustomerCardProps) {
  const { id, user, hometown } = customer;
  return (
    <RowCard
      picture={<Avatar name={user.name} uri={user.avatar} />}
      title={user.name}
      subtitle={`Khách hàng #${id}`}
      pill={<Pill {...accountState(user.isActive)} />}
      facts={[
        { icon: Phone, text: user.phoneNumber || "Chưa có số điện thoại" },
        ...(user.email ? [{ icon: Mail, text: user.email }] : []),
        { icon: MapPin, text: hometown || "Chưa có quê quán" },
      ]}
      onPress={() => onPress(customer)}
      onMore={() => onMore(customer)}
    />
  );
});
