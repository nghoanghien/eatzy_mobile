import React, { useCallback, useMemo, useState } from "react";
import { customerApi } from "@repo/api";
import { useItemSheet } from "@repo/app-ui";
import type { ResCustomerProfileDTO } from "@repo/types";
import { Eye, Lock, LockOpen, Pencil, Trash2, Users, useSwipeConfirmation } from "@repo/ui";
import { ActionSheet, type RowAction } from "@/components/ActionSheet";
import { ListPage } from "@/components/ListPage";
import { useAccountLock } from "@/hooks/useAccountLock";
import { useAdminList, type ListParams } from "@/hooks/useAdminList";
import { useAdminMutation } from "@/hooks/useAdminMutation";
import { useFilters, type FilterGroup } from "@/hooks/useFilters";
import { all, contains } from "@/shared/query";
import { CustomerCard } from "./CustomerCard";
import { CustomerDetails } from "./CustomerDetails";
import { CustomerForm } from "./CustomerForm";

const GROUPS: FilterGroup[] = [
  {
    id: "account",
    label: "Tài khoản",
    kind: "one",
    options: [
      { value: "true", label: "Hoạt động" },
      { value: "false", label: "Đã khóa" },
    ],
  },
];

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

  const actions = useItemSheet<ResCustomerProfileDTO>(list.rows[0], 3500);
  const details = useItemSheet<ResCustomerProfileDTO>(list.rows[0], 5000);
  const form = useItemSheet<ResCustomerProfileDTO>(null, 0);
  const latest = (item: ResCustomerProfileDTO | null) => list.rows.find(({ id }) => id === item?.id) ?? item;

  const { confirm } = useSwipeConfirmation();
  const lock = useAccountLock(["admin-customers"], "khách hàng");
  const { run: remove } = useAdminMutation((id: number) => customerApi.deleteCustomer(id), {
    refreshes: ["admin-customers"],
    success: { title: "Đã xóa hồ sơ khách hàng" },
  });

  const customer = latest(actions.item);
  const { open: openDetails } = details;
  const { open: openForm } = form;
  const { open: openActions } = actions;
  const rowActions = useMemo<RowAction[]>(() => {
    if (!customer) return [];
    const { id, name, isActive } = customer.user;
    return [
      { icon: Eye, label: "Xem hồ sơ", onPress: () => openDetails(customer) },
      { icon: Pencil, label: "Chỉnh sửa", onPress: () => openForm(customer) },
      {
        icon: isActive ? Lock : LockOpen,
        label: isActive ? "Khóa tài khoản" : "Mở khóa tài khoản",
        onPress: () => lock({ id, name, isActive }),
      },
      {
        icon: Trash2,
        label: "Xóa hồ sơ",
        isDanger: true,
        onPress: () =>
          confirm({
            title: "Xóa hồ sơ khách hàng?",
            description: `Hồ sơ của ${name} sẽ bị xóa vĩnh viễn. Thao tác này không hoàn tác được.`,
            confirmText: "Trượt để xóa",
            type: "danger",
            onConfirm: async () => {
              await remove(customer.id);
            },
          }),
      },
    ];
  }, [confirm, customer, lock, openDetails, openForm, remove]);

  const renderItem = useCallback(
    (item: ResCustomerProfileDTO) => <CustomerCard customer={item} onPress={openDetails} onMore={openActions} />,
    [openActions, openDetails],
  );

  return (
    <>
      <ListPage
        title="Khách hàng"
        noun="khách hàng"
        icon={Users}
        list={list}
        renderItem={renderItem}
        search={search}
        onSearch={setSearch}
        searchPlaceholder="Tìm tên, số điện thoại, quê quán"
        filters={filters}
      />
      <ActionSheet sheet={actions} title={customer?.user.name ?? ""} actions={rowActions} />
      <CustomerDetails sheet={details} customer={latest(details.item)} onEdit={openForm} />
      {form.isInUse && form.item ? (
        <CustomerForm key={`${form.session}-${form.item.id}`} sheet={form} customer={form.item} />
      ) : null}
    </>
  );
}
