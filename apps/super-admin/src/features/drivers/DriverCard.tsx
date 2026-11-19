import React from "react";
import type { DriverProfile } from "@repo/types";
import { Bike, IdCard, Lock } from "@repo/ui";
import { Avatar } from "@/components/Avatar";
import { Pill } from "@/components/Pill";
import { RowCard } from "@/components/RowCard";
import { shortVnd } from "@/shared/format";
import { documentStatus, driverStatus } from "@/shared/labels";
import { vehicleTypeOf } from "./driver";

interface DriverCardProps {
  driver: DriverProfile;
  onPress: (driver: DriverProfile) => void;
  onMore: (driver: DriverProfile) => void;
}

export const DriverCard = React.memo(function DriverCard({ driver, onPress, onMore }: DriverCardProps) {
  const { id, user, vehicle_brand: brand, vehicle_model: model } = driver;
  return (
    <RowCard
      picture={<Avatar name={user.name} uri={driver.profile_photo} size={44} radius={16} />}
      eyebrow={`Tài xế #${id}`}
      title={user.name}
      facts={[
        {
          icon: Bike,
          text: [
            driver.vehicle_license_plate || "Chưa có biển số",
            [brand, model].filter(Boolean).join(" ") || vehicleTypeOf(driver.vehicle_type),
          ].join(" · "),
        },
        { icon: IdCard, text: `Hồ sơ ${documentStatus(driver.profile_photo_status).label.toLowerCase()}` },
      ]}
      pill={
        <>
          <Pill {...driverStatus(driver.status)} />
          {user.isActive === false ? <Pill label="Bị khóa" tone="red" icon={Lock} /> : null}
        </>
      }
      figures={[
        { label: "Đánh giá", value: `${(driver.averageRating ?? 0).toFixed(1).replace(".", ",")} ★` },
        { label: "Hạn mức COD", value: shortVnd(driver.codLimit) },
      ]}
      onPress={() => onPress(driver)}
      onMore={() => onMore(driver)}
    />
  );
});
