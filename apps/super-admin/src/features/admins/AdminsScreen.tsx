import React, { useCallback, useMemo, useRef, useState } from "react";
import { adminApi } from "@repo/api";
import { ItemSheet, useItemSheetHandle } from "@repo/app-ui";
import { useAuthStore } from "@repo/store";
import type { Admin } from "@repo/types";
import { KeyRound, LayoutDashboard, Lock, LockOpen, ShieldCheck, UserPlus, useSwipeConfirmation } from "@repo/ui";
import {
  ActionSheet,
  type FilterGroup,
  ListPage,
  RowCard,
  type RowAction,
  type TableOptions,
  useFilters,
} from "@repo/app-ui/kit";
import { useAdminList } from "@/hooks/useAdminList";
import { useAdminMutation } from "@/hooks/useAdminMutation";
import { accountState } from "@/shared/labels";
import { AdminDetails } from "./AdminDetails";
import { AdminForm } from "./AdminForm";
import { accessText, loadAdmins } from "./admins";
import { ADMIN_COLUMNS } from "./adminTable";

const GROUPS: FilterGroup[] = [
  {
    id: "access",
    label: "Access",
    kind: "one",
    options: [
      { value: "main", label: "Main admin" },
      { value: "some", label: "Some pages" },
    ],
  },
  {
    id: "account",
    label: "Account",
    kind: "one",
    options: [
      { value: "active", label: "Active" },
      { value: "locked", label: "Locked" },
    ],
  },
];

const NO_ACTIONS: RowAction[] = [];
const NEW_ADMIN = { id: 0 };

/** Only main admins have this page. */
export function AdminsScreen() {
  const ownId = useAuthStore((s) => s.user?.id);
  const [search, setSearch] = useState("");
  const filters = useFilters(GROUPS);
  const list = useAdminList("admin-admins", loadAdmins, {
    size: 100,
    search,
    filter: Object.values(filters.values).flat().join(),
  });

  const { handle: actionsSheet, open: openActions } = useItemSheetHandle<Admin>();
  const { handle: detailsSheet, open: openDetails } = useItemSheetHandle<Admin>();
  const { handle: formSheet, open: openForm } = useItemSheetHandle<typeof NEW_ADMIN>();
  const latest = (item: Admin | null) => list.rows.find(({ id }) => id === item?.id) ?? item;

  const { confirm } = useSwipeConfirmation();
  const { run: setActive } = useAdminMutation(
    ({ id, isActive }: { id: number; isActive: boolean }) => adminApi.change(id, { isActive }),
    { refreshes: ["admin-admins"], success: { title: "Account status updated" } },
  );

  const actionsOf = (admin: Admin): RowAction[] => {
    const { id, name, isActive } = admin;
    if (id === ownId) return NO_ACTIONS;
    return [
      { icon: KeyRound, label: "Change access", tone: "lime", onPress: () => openDetails(admin) },
      {
        icon: isActive ? Lock : LockOpen,
        label: isActive ? "Lock account" : "Unlock account",
        tone: isActive ? "amber" : "lime",
        onPress: () =>
          confirm({
            title: isActive ? "Lock this admin account?" : "Unlock this admin account?",
            description: isActive
              ? `${name} is signed out at once and cannot log in until the account is unlocked.`
              : `${name} will be able to log in and use the same pages as before.`,
            confirmText: isActive ? "Slide to lock" : "Slide to unlock",
            type: isActive ? "danger" : "success",
            onConfirm: async () => {
              await setActive({ id, isActive: !isActive });
            },
          }),
      },
    ];
  };
  const latestActions = useRef(actionsOf);
  latestActions.current = actionsOf;
  const table = useMemo<TableOptions<Admin>>(
    () => ({
      columns: ADMIN_COLUMNS,
      actions: (item) => latestActions.current(item),
      actionCount: 2,
      onPress: openDetails,
    }),
    [openDetails],
  );

  const renderItem = useCallback(
    (admin: Admin) => {
      const { role, pages } = accessText(admin);
      const isSelf = admin.id === ownId;
      return (
        <RowCard
          number={isSelf ? "You" : `#${admin.id}`}
          title={admin.name}
          person={{}}
          status={accountState(admin.isActive)}
          detail={admin.email}
          fact={{
            icon: admin.isMain ? ShieldCheck : LayoutDashboard,
            text: admin.isMain ? `${role} · ${pages}` : pages,
          }}
          onPress={() => openDetails(admin)}
          onMore={isSelf ? undefined : () => openActions(admin)}
        />
      );
    },
    [openActions, openDetails, ownId],
  );

  return (
    <>
      <ListPage
        title="Admins"
        noun="admin"
        icon={ShieldCheck}
        list={list}
        renderItem={renderItem}
        search={search}
        onSearch={setSearch}
        searchPlaceholder="Search name, email or phone"
        filters={filters}
        table={table}
        actions={[{ icon: UserPlus, label: "Add Admin", onPress: () => openForm(NEW_ADMIN), isMain: true }]}
      />
      <ItemSheet handle={actionsSheet} first={list.rows[0]} delay={3500}>
        {(sheet) => {
          const admin = latest(sheet.item);
          return (
            <ActionSheet sheet={sheet} title={admin?.name ?? ""} actions={admin ? actionsOf(admin) : NO_ACTIONS} />
          );
        }}
      </ItemSheet>
      <ItemSheet handle={detailsSheet} first={list.rows[0]} delay={2500} isKeyed>
        {(sheet, formKey) =>
          (sheet.isPrepared || sheet.isInUse) && sheet.item ? (
            <AdminDetails
              key={formKey}
              sheet={sheet}
              admin={latest(sheet.item) ?? sheet.item}
              isSelf={sheet.item.id === ownId}
            />
          ) : null
        }
      </ItemSheet>
      <ItemSheet handle={formSheet} first={NEW_ADMIN} delay={2000} isKeyed>
        {(sheet, formKey) => (sheet.isPrepared || sheet.isInUse ? <AdminForm key={formKey} sheet={sheet} /> : null)}
      </ItemSheet>
    </>
  );
}
