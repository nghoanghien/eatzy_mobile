import React from "react";
import type { ResCustomerProfileDTO } from "@repo/types";
import { MapPin } from "@repo/ui";
import { RowCard } from "@repo/app-ui/kit";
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
      number={`#${id}`}
      title={user.name}
      photo={user.avatar}
      person={user}
      status={accountState(user.isActive)}
      detail={user.phoneNumber || "No phone number yet"}
      fact={{ icon: MapPin, text: hometown || "No hometown yet" }}
      onPress={() => onPress(customer)}
      onMore={() => onMore(customer)}
    />
  );
});
