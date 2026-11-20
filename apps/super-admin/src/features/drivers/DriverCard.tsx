import React from "react";
import type { DriverProfile } from "@repo/types";
import { Bike, IdCard } from "@repo/ui";
import { RowCard } from "@/components/RowCard";
import { shortVnd } from "@/shared/format";
import { accountState, documentStatus, driverStatus } from "@/shared/labels";
import { vehicleTypeOf } from "./driver";

interface DriverCardProps {
  driver: DriverProfile;
  onPress: (driver: DriverProfile) => void;
  onMore: (driver: DriverProfile) => void;
}

export const DriverCard = React.memo(function DriverCard({ driver, onPress, onMore }: DriverCardProps) {
  const { id, user, vehicle_brand: brand, vehicle_model: model, profile_photo_status: papers } = driver;
  return (
    <RowCard
      number={`#${id}`}
      title={user.name}
      photo={driver.profile_photo}
      status={user.isActive === false ? accountState(false) : driverStatus(driver.status)}
      rating={driver.averageRating}
      figure={{ label: "COD limit", value: shortVnd(driver.codLimit) }}
      detail={[brand, model].filter(Boolean).join(" ") || vehicleTypeOf(driver.vehicle_type)}
      // What still has to be done about it comes first
      fact={
        papers === "APPROVED"
          ? { icon: Bike, text: driver.vehicle_license_plate || "No plate yet" }
          : { icon: IdCard, text: `Papers: ${documentStatus(papers).label}`, isWarning: true }
      }
      onPress={() => onPress(driver)}
      onMore={() => onMore(driver)}
    />
  );
});
