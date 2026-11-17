import React from "react";
import type { DriverProfile } from "@repo/types";
import { Bike, IdCard, Lock, Mail } from "@repo/ui";
import { Avatar } from "@/components/Avatar";
import { Pill } from "@/components/Pill";
import { RowCard } from "@/components/RowCard";
import { shortVnd, thousands } from "@/shared/format";
import { documentStatus, driverStatus } from "@/shared/labels";
import { vehicleTypeOf } from "./driver";

interface DriverCardProps {
  driver: DriverProfile;
  onPress: (driver: DriverProfile) => void;
  onMore: (driver: DriverProfile) => void;
}

export const DriverCard = React.memo(function DriverCard({ driver, onPress, onMore }: DriverCardProps) {
  const { id, user, vehicle_brand: brand, vehicle_model: model } = driver;
  const document = documentStatus(driver.profile_photo_status);
  return (
    <RowCard
      picture={<Avatar name={user.name} uri={driver.profile_photo} />}
      title={user.name}
      subtitle={`Tài xế #${id}`}
      pill={
        <>
          <Pill {...driverStatus(driver.status)} />
          <Pill {...document} label={`Hồ sơ: ${document.label.toLowerCase()}`} icon={IdCard} />
          {user.isActive === false ? <Pill label="Đã khóa" tone="red" icon={Lock} /> : null}
        </>
      }
      facts={[
        { icon: Mail, text: user.email },
        {
          icon: Bike,
          text: [
            driver.vehicle_license_plate || "Chưa có biển số",
            [brand, model].filter(Boolean).join(" ") || vehicleTypeOf(driver.vehicle_type),
          ].join(" · "),
        },
      ]}
      figures={[
        { label: "Đánh giá", value: `${(driver.averageRating ?? 0).toFixed(1).replace(".", ",")} ★` },
        { label: "Chuyến", value: thousands(driver.completedTrips ?? 0) },
        { label: "Hạn mức COD", value: shortVnd(driver.codLimit) },
      ]}
      onPress={() => onPress(driver)}
      onMore={() => onMore(driver)}
    />
  );
});
