import React from "react";
import type { ResCustomerProfileDTO } from "@repo/types";
import { MapPin } from "@repo/ui";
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
      number={`#${id}`}
      title={user.name}
      photo={user.avatar}
      status={accountState(user.isActive)}
      figure={{ label: "Joined", value: dateOf(createdAt) }}
      detail={user.phoneNumber || "No phone number yet"}
      fact={{ icon: MapPin, text: hometown || "No hometown yet" }}
      onPress={() => onPress(customer)}
      onMore={() => onMore(customer)}
    />
  );
});
