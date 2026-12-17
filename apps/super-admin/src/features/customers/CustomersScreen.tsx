import React, { useCallback, useMemo, useRef, useState } from "react";
import { customerApi } from "@repo/api";
import { ItemSheet, useItemSheetHandle } from "@repo/app-ui";
import type { ResCustomerProfileDTO } from "@repo/types";
import { Eye, Lock, LockOpen, Pencil, Trash2, Users, useSwipeConfirmation } from "@repo/ui";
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
import { all, contains } from "@/shared/query";
import { CustomerCard } from "./CustomerCard";
import { CustomerDetails } from "./CustomerDetails";
import { CustomerForm } from "./CustomerForm";
import { CUSTOMER_COLUMNS } from "./customerTable";

const GROUPS: FilterGroup[] = [
  {
    id: "account",
    label: "Account",
    kind: "one",
    options: [
      { value: "true", label: "Active" },
      { value: "false", label: "Locked" },
    ],
  },
];

const NO_ACTIONS: RowAction[] = [];
const load = (params: ListParams) => customerApi.getAllCustomers(params);

export function CustomersScreen() {
  const [search, setSearch] = useState("");
  const filters = useFilters(GROUPS);
  const account = filters.values.account?.[0];
  const list = useAdminList("admin-customers", load, {
    size: 10,
    sort: "id,desc",
    filter: all([
      contains(["user.name", "user.phoneNumber", "hometown"], search),
      account ? `user.isActive:${account}` : "",
    ]),
  });

  const { handle: actionsSheet, open: openActions } = useItemSheetHandle<ResCustomerProfileDTO>();
  const { handle: detailsSheet, open: openDetails } = useItemSheetHandle<ResCustomerProfileDTO>();
  const { handle: formSheet, open: openForm } = useItemSheetHandle<ResCustomerProfileDTO>();
  const latest = (item: ResCustomerProfileDTO | null) => list.rows.find(({ id }) => id === item?.id) ?? item;

  const { confirm } = useSwipeConfirmation();
  const lock = useAccountLock(["admin-customers"], "customer");
  const { run: remove } = useAdminMutation((id: number) => customerApi.deleteCustomer(id), {
    refreshes: ["admin-customers"],
    success: { title: "Customer profile deleted" },
  });

  const actionsOf = (customer: ResCustomerProfileDTO): RowAction[] => {
    const { id, name, isActive } = customer.user;
    return [
      { icon: Eye, label: "View profile", onPress: () => openDetails(customer) },
      { icon: Pencil, label: "Edit", tone: "lime", onPress: () => openForm(customer) },
      {
        icon: isActive ? Lock : LockOpen,
        label: isActive ? "Lock account" : "Unlock account",
        tone: isActive ? "amber" : "lime",
        onPress: () => lock({ id, name, isActive }),
      },
      {
        icon: Trash2,
        label: "Delete profile",
        isDanger: true,
        onPress: () =>
          confirm({
            title: "Delete the customer profile?",
            description: `The profile of ${name} will be deleted for good. This cannot be undone.`,
            confirmText: "Slide to delete",
            type: "danger",
            onConfirm: async () => {
              await remove(customer.id);
            },
          }),
      },
    ];
  };
  const latestActions = useRef(actionsOf);
  latestActions.current = actionsOf;
  const table = useMemo<TableOptions<ResCustomerProfileDTO>>(
    () => ({
      columns: CUSTOMER_COLUMNS,
      // The profile opens with a tap on the row
      actions: (item) => latestActions.current(item).slice(1),
      actionCount: 3,
      onPress: openDetails,
    }),
    [openDetails],
  );

  const renderItem = useCallback(
    (item: ResCustomerProfileDTO) => <CustomerCard customer={item} onPress={openDetails} onMore={openActions} />,
    [openActions, openDetails],
  );

  return (
    <>
      <ListPage
        title="Customers"
        noun="customer"
        icon={Users}
        list={list}
        renderItem={renderItem}
        search={search}
        onSearch={setSearch}
        searchPlaceholder="Search name, phone or hometown"
        filters={filters}
        table={table}
      />
      <ItemSheet handle={actionsSheet} first={list.rows[0]} delay={3500}>
        {(sheet) => {
          const customer = latest(sheet.item);
          return (
            <ActionSheet
              sheet={sheet}
              title={customer?.user.name ?? ""}
              actions={customer ? actionsOf(customer) : NO_ACTIONS}
            />
          );
        }}
      </ItemSheet>
      <ItemSheet handle={detailsSheet} first={list.rows[0]} delay={5000} isInstant>
        {(sheet) => <CustomerDetails sheet={sheet} customer={latest(sheet.item)} onEdit={openForm} />}
      </ItemSheet>
      <ItemSheet handle={formSheet} first={list.rows[0]} delay={2500} isKeyed>
        {(sheet, formKey) =>
          (sheet.isPrepared || sheet.isInUse) && sheet.item ? (
            <CustomerForm key={formKey} sheet={sheet} customer={sheet.item} />
          ) : null
        }
      </ItemSheet>
    </>
  );
}
