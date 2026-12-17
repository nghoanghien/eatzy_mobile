import React, { useCallback, useMemo, useRef, useState } from "react";
import { driverApi } from "@repo/api";
import { ItemSheet, useIsTablet, useItemSheetHandle } from "@repo/app-ui";
import type { DriverProfile } from "@repo/types";
import { ClipboardCheck, Eye, Lock, LockOpen, Trash2, Truck, UserPlus, useSwipeConfirmation } from "@repo/ui";
import {
  ActionSheet,
  type FilterGroup,
  ListPage,
  type RowAction,
  type TableOptions,
  useFilters,
} from "@repo/app-ui/kit";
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
import { DRIVER_COLUMNS } from "./driverTable";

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
const NO_ACTIONS: RowAction[] = [];

export function DriversScreen() {
  const isTablet = useIsTablet();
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

  const { handle: actionsSheet, open: openActions } = useItemSheetHandle<DriverProfile>();
  const { handle: detailsSheet, open: openDetails } = useItemSheetHandle<DriverProfile>();
  const { handle: auditSheet, open: openAudit } = useItemSheetHandle<DriverProfile>();
  const { handle: onboardSheet, open: openOnboard } = useItemSheetHandle<{ id: 0 }>();
  const latest = (item: DriverProfile | null) => list.rows.find(({ id }) => id === item?.id) ?? item;

  const { confirm } = useSwipeConfirmation();
  const lock = useAccountLock([...REFRESHES], "driver");
  const { run: remove } = useAdminMutation((id: number) => driverApi.deleteDriverProfile(id), {
    refreshes: [...REFRESHES],
    success: { title: "Driver profile deleted" },
  });

  const actionsOf = (driver: DriverProfile): RowAction[] => {
    const isActive = driver.user.isActive !== false;
    return [
      { icon: Eye, label: "View profile", onPress: () => openDetails(driver) },
      { icon: ClipboardCheck, label: "Review and edit", tone: "lime", onPress: () => openAudit(driver) },
      {
        icon: isActive ? Lock : LockOpen,
        label: isActive ? "Lock account" : "Unlock account",
        tone: isActive ? "amber" : "lime",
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
  };
  const latestActions = useRef(actionsOf);
  latestActions.current = actionsOf;
  const table = useMemo<TableOptions<DriverProfile>>(
    () => ({
      columns: DRIVER_COLUMNS,
      // The profile opens with a tap on the row
      actions: (item) => latestActions.current(item).slice(1),
      actionCount: 3,
      onPress: openDetails,
    }),
    [openDetails],
  );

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
        table={table}
        header={isTablet ? null : <KycQueue onOpen={openAudit} />}
        aside={<KycQueue onOpen={openAudit} isButton />}
        actions={[{ icon: UserPlus, label: "Add Driver", onPress: () => openOnboard(NEW_DRIVER), isMain: true }]}
      />
      <ItemSheet handle={actionsSheet} first={list.rows[0]} delay={3000}>
        {(sheet) => {
          const driver = latest(sheet.item);
          return (
            <ActionSheet
              sheet={sheet}
              title={driver?.user.name ?? ""}
              actions={driver ? actionsOf(driver) : NO_ACTIONS}
            />
          );
        }}
      </ItemSheet>
      <ItemSheet handle={detailsSheet} first={list.rows[0]} delay={4500} isInstant>
        {(sheet) => <DriverDetails sheet={sheet} driver={latest(sheet.item)} onEdit={openAudit} />}
      </ItemSheet>
      <ItemSheet handle={auditSheet} first={null} delay={0}>
        {(sheet, formKey) =>
          sheet.isInUse && sheet.item ? <DriverAudit key={formKey} sheet={sheet} driver={sheet.item} /> : null
        }
      </ItemSheet>
      <ItemSheet handle={onboardSheet} first={NEW_DRIVER} delay={2000} isKeyed>
        {(sheet, formKey) => (sheet.isPrepared || sheet.isInUse ? <DriverOnboard key={formKey} sheet={sheet} /> : null)}
      </ItemSheet>
    </>
  );
}
