import React from "react";
import type { Restaurant } from "@repo/types";
import { MapPin } from "@repo/ui";
import { RowCard } from "@repo/app-ui/kit";
import { accountState, storeStatus } from "@/shared/labels";

interface StoreCardProps {
  store: Restaurant;
  onPress: (store: Restaurant) => void;
  onMore: (store: Restaurant) => void;
}

export const StoreCard = React.memo(function StoreCard({ store, onPress, onMore }: StoreCardProps) {
  const { id, name, avatarUrl, coverImageUrl, status, owner, ownerId, address, averageRating, commissionRate } = store;
  return (
    <RowCard
      number={`#${id}`}
      title={name}
      photo={avatarUrl || coverImageUrl}
      status={owner?.isActive === false ? accountState(false) : storeStatus(status)}
      rating={averageRating}
      figure={{ label: "Commission", value: `${commissionRate ?? 0}%` }}
      detail={owner?.name || (ownerId ? `Owner #${ownerId}` : "No owner yet")}
      fact={{ icon: MapPin, text: address || "No address yet" }}
      onPress={() => onPress(store)}
      onMore={() => onMore(store)}
    />
  );
});
