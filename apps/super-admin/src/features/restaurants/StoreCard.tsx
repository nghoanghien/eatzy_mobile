import React from "react";
import type { Restaurant } from "@repo/types";
import { Lock, MapPin, Phone, User } from "@repo/ui";
import { Avatar } from "@/components/Avatar";
import { Pill } from "@/components/Pill";
import { RowCard } from "@/components/RowCard";
import { thousands } from "@/shared/format";
import { storeStatus } from "@/shared/labels";

interface StoreCardProps {
  store: Restaurant;
  onPress: (store: Restaurant) => void;
  onMore: (store: Restaurant) => void;
}

export const StoreCard = React.memo(function StoreCard({ store, onPress, onMore }: StoreCardProps) {
  const { id, name, slug, avatarUrl, status, owner, address, contactPhone, averageRating, reviewCount } = store;
  return (
    <RowCard
      picture={<Avatar name={name} uri={avatarUrl} />}
      title={name}
      subtitle={`#${id}${slug ? ` · ${slug}` : ""}`}
      pill={
        <>
          <Pill {...storeStatus(status)} />
          {owner?.isActive === false ? <Pill label="Đối tác bị khóa" tone="red" icon={Lock} /> : null}
        </>
      }
      facts={[
        { icon: User, text: owner?.name || "Chưa có chủ cửa hàng" },
        { icon: MapPin, text: address || "Chưa có địa chỉ" },
        { icon: Phone, text: contactPhone || "Chưa có số điện thoại" },
      ]}
      figures={[
        { label: "Đánh giá", value: `${(averageRating ?? 0).toFixed(1).replace(".", ",")} ★` },
        { label: "Lượt đánh giá", value: thousands(reviewCount ?? 0) },
        { label: "Hoa hồng", value: `${store.commissionRate ?? 0}%` },
      ]}
      onPress={() => onPress(store)}
      onMore={() => onMore(store)}
    />
  );
});
