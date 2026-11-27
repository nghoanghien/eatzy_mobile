import React from "react";
import type { ResCustomerProfileDTO } from "@repo/types";
import { MapPin } from "@repo/ui";
import { dateOf, RowCard } from "@repo/app-ui/kit";
import { accountState } from "@/shared/labels";

interface CustomerCardProps {
  customer: ResCustomerProfileDTO;
  onPress: (customer: ResCustomerProfileDTO) => void;
  onMore: (customer: ResCustomerProfileDTO) => void;
}

export const CustomerCard = React.memo(function CustomerCard({ customer, onPress, onMore }: CustomerCardProps) {
  const { id, user, hometown, createdAt, date_of_birth: birthday } = customer;
  return (
    <RowCard
      number={`#${id}`}
      title={user.name}
      photo={user.avatar}
      person={user}
      status={accountState(user.isActive)}
      // Not every server says when somebody joined
      figure={createdAt ? { label: "Joined", value: dateOf(createdAt) } : { label: "Born", value: dateOf(birthday) }}
      detail={user.phoneNumber || "No phone number yet"}
      fact={{ icon: MapPin, text: hometown || "No hometown yet" }}
      onPress={() => onPress(customer)}
      onMore={() => onMore(customer)}
    />
  );
});
