import React from "react";
import type { DriverProfile } from "@repo/types";
import { Lines, Pill, Rating, Who, count, shortVnd, vehicleName, type TableColumn } from "@repo/app-ui/kit";
import { accountState, documentStatus, driverStatus } from "@/shared/labels";
import { vehicleTypeOf } from "./driver";

/** What the web shows of each driver, for a tablet. */
export const DRIVER_COLUMNS: TableColumn<DriverProfile>[] = [
  {
    id: "driver",
    label: "Driver",
    flex: 2.4,
    sort: "user.name",
    shape: "who",
    cell: ({ id, user, profile_photo: photo }) => (
      <Who name={user.name} photo={photo} person={user} title={user.name} note={`#${id} · ${user.email}`} />
    ),
  },
  {
    id: "vehicle",
    label: "Vehicle",
    flex: 1.6,
    sort: "vehicleLicensePlate",
    cell: ({ vehicle_license_plate: plate, vehicle_brand: brand, vehicle_model: model, vehicle_type: type }) => (
      <Lines title={plate || "No plate yet"} note={vehicleName(brand, model) || vehicleTypeOf(type)} />
    ),
  },
  {
    id: "rating",
    label: "Rating",
    flex: 1,
    sort: "averageRating",
    cell: ({ averageRating, completedTrips }) => (
      <Rating value={averageRating} note={count(completedTrips ?? 0, "trip")} />
    ),
  },
  {
    id: "cod",
    label: "Cash limit",
    flex: 0.9,
    isExtra: true,
    cell: ({ codLimit }) => <Lines title={codLimit ? shortVnd(codLimit) : "--"} note="COD" />,
  },
  {
    id: "papers",
    label: "Papers",
    flex: 1.2,
    isExtra: true,
    shape: "pill",
    cell: ({ profile_photo_status: papers }) => <Pill {...documentStatus(papers)} />,
  },
  {
    id: "status",
    label: "Status",
    flex: 1.15,
    shape: "pill",
    cell: ({ user, status }) => <Pill {...(user.isActive === false ? accountState(false) : driverStatus(status))} />,
  },
];
