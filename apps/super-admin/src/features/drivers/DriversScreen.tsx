import React, { useCallback, useMemo, useState } from "react";
import { driverApi } from "@repo/api";
import { useItemSheet } from "@repo/app-ui";
import type { DriverProfile } from "@repo/types";
import { ClipboardCheck, Eye, Lock, LockOpen, Trash2, Truck, UserPlus, useSwipeConfirmation } from "@repo/ui";
import { ActionSheet, type FilterGroup, ListPage, type RowAction, useFilters } from "@repo/app-ui/kit";
import { useAccountLock } from "@/hooks/useAccountLock";
import { useAdminList, type ListParams } from "@/hooks/useAdminList";
import { useAdminMutation } from "@/hooks/useAdminMutation";
import { DRIVER_OPTIONS } from "@/shared/labels";
import { all, contains, oneOf } from "@/shared/query";
import { DriverAudit } from "./DriverAudit";
import { DriverCard } from "./DriverCard";
import { DriverDetails } from "./DriverDetails";
import { DriverOnboard } from "./DriverOnboard";
import { KycQueue } from "./KycQueue";
import { VEHICLE_TYPES } from "./driver";

// The server filters and sorts by the names of its own fields, not by those in its answers
const GROUPS: FilterGroup[] = [
  { id: "status", label: "Availability", options: DRIVER_OPTIONS },
  {
    id: "account",
    label: "Account",
    kind: "one",
    options: [
      { value: "true", label: "Active" },
      { value: "false", label: "Locked" },
    ],
  },
  {
    id: "approved",
    label: "Approved papers",
    options: [
      { value: "nationalIdStatus", label: "CCCD" },
      { value: "driverLicenseStatus", label: "Driver's license" },
      { value: "bankAccountStatus", label: "Bank account" },
    ],
  },
  { id: "vehicle", label: "Vehicle type", options: VEHICLE_TYPES },
];

const SORTS = [
  { value: "id", label: "Newest" },
  { value: "user.name", label: "Name" },
  { value: "vehicleLicensePlate", label: "License plate" },
  { value: "averageRating", label: "Rating" },
  { value: "user.isActive", label: "Account" },
];

const load = (params: ListParams) => driverApi.getAllDriverProfiles(params);
const REFRESHES = ["admin-drivers", "admin-kyc"] as const;

const NEW_DRIVER = { id: 0 } as const;

export function DriversScreen() {
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("id,desc");
  const filters = useFilters(GROUPS);
  const { status, account, approved, vehicle } = filters.values;
  const list = useAdminList("admin-drivers", load, {
    size: 15,
    sort,
    filter: all([
      contains(["user.name", "user.email", "nationalIdNumber"], search),
      oneOf("status", status),
      account?.[0] ? `user.isActive:${account[0]}` : "",
      ...(approved ?? []).map((field) => `${field}:'APPROVED'`),
      oneOf("vehicleType", vehicle),
    ]),
  });

  const actions = useItemSheet<DriverProfile>(list.rows[0], 3000);
  const details = useItemSheet<DriverProfile>(list.rows[0], 4500);
  const audit = useItemSheet<DriverProfile>(null, 0);
  const onboard = useItemSheet<{ id: 0 }>(NEW_DRIVER, 2000, { isKeyed: true });
  const latest = (item: DriverProfile | null) => list.rows.find(({ id }) => id === item?.id) ?? item;

  const { confirm } = useSwipeConfirmation();
  const lock = useAccountLock([...REFRESHES], "driver");
  const { run: remove } = useAdminMutation((id: number) => driverApi.deleteDriverProfile(id), {
    refreshes: [...REFRESHES],
    success: { title: "Driver profile deleted" },
  });

  const driver = latest(actions.item);
  const { open: openAudit } = audit;
  const { open: openDetails } = details;
  const { open: openActions } = actions;
  const rowActions = useMemo<RowAction[]>(() => {
    if (!driver) return [];
    const isActive = driver.user.isActive !== false;
    return [
      { icon: Eye, label: "View profile", onPress: () => openDetails(driver) },
      { icon: ClipboardCheck, label: "Review and edit", onPress: () => openAudit(driver) },
      {
        icon: isActive ? Lock : LockOpen,
        label: isActive ? "Lock account" : "Unlock account",
        onPress: () => lock({ id: driver.user.id, name: driver.user.name, isActive }),
      },
      {
        icon: Trash2,
        label: "Delete profile",
        isDanger: true,
        onPress: () =>
          confirm({
            title: "Delete the driver profile?",
            description: `The profile of ${driver.user.name} will be deleted for good. This cannot be undone.`,
            confirmText: "Slide to delete",
            type: "danger",
            onConfirm: async () => {
              await remove(driver.id);
            },
          }),
      },
    ];
  }, [confirm, driver, lock, openAudit, openDetails, remove]);

  const renderItem = useCallback(
    (item: DriverProfile) => <DriverCard driver={item} onPress={openDetails} onMore={openActions} />,
    [openActions, openDetails],
  );

  return (
    <>
      <ListPage
        title="Drivers"
        noun="driver"
        icon={Truck}
        list={list}
        renderItem={renderItem}
        search={search}
        onSearch={setSearch}
        searchPlaceholder="Search name, email or ID number"
        filters={filters}
        sort={{ fields: SORTS, value: sort, onChange: setSort }}
        header={<KycQueue onOpen={openAudit} />}
        actions={[{ icon: UserPlus, label: "Add Driver", onPress: () => onboard.open(NEW_DRIVER), isMain: true }]}
      />
      <ActionSheet sheet={actions} title={driver?.user.name ?? ""} actions={rowActions} />
      <DriverDetails sheet={details} driver={latest(details.item)} onEdit={openAudit} />
      {audit.isInUse && audit.item ? (
        <DriverAudit key={`${audit.session}-${audit.item.id}`} sheet={audit} driver={audit.item} />
      ) : null}
      {onboard.isPrepared || onboard.isInUse ? <DriverOnboard key={onboard.session} sheet={onboard} /> : null}
    </>
  );
}
