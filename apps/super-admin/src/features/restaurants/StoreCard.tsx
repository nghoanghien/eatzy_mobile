import React from "react";
import type { Restaurant } from "@repo/types";
import { Lock, MapPin, User } from "@repo/ui";
import { Avatar } from "@/components/Avatar";
import { Pill } from "@/components/Pill";
import { RowCard } from "@/components/RowCard";
import { storeStatus } from "@/shared/labels";

interface StoreCardProps {
  store: Restaurant;
  onPress: (store: Restaurant) => void;
  onMore: (store: Restaurant) => void;
}

export const StoreCard = React.memo(function StoreCard({ store, onPress, onMore }: StoreCardProps) {
  const { id, name, avatarUrl, status, owner, address, averageRating } = store;
  return (
    <RowCard
      picture={<Avatar name={name} uri={avatarUrl} size={44} radius={16} />}
      eyebrow={`Cửa hàng #${id}`}
      title={name}
      facts={[
        { icon: User, text: owner?.name || "Chưa có chủ cửa hàng" },
        { icon: MapPin, text: address || "Chưa có địa chỉ" },
      ]}
      pill={
        <>
          <Pill {...storeStatus(status)} />
          {owner?.isActive === false ? <Pill label="Bị khóa" tone="red" icon={Lock} /> : null}
        </>
      }
      figures={[
        { label: "Đánh giá", value: `${(averageRating ?? 0).toFixed(1).replace(".", ",")} ★` },
        { label: "Hoa hồng", value: `${store.commissionRate ?? 0}%` },
      ]}
      onPress={() => onPress(store)}
      onMore={() => onMore(store)}
    />
  );
});
