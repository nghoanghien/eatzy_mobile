import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { restaurantApi } from "@repo/api";
import { useIsPageVisible, useItemSheet } from "@repo/app-ui";
import type { Restaurant } from "@repo/types";
import { Eye, Lock, LockOpen, Pencil, Plus, Store, Trash2, useSwipeConfirmation } from "@repo/ui";
import {
  ActionSheet,
  type FilterGroup,
  ListPage,
  type RowAction,
  type TableOptions,
  useFilters,
} from "@repo/app-ui/kit";
import { useAccountLock } from "@/hooks/useAccountLock";
import { useAdminList } from "@/hooks/useAdminList";
import { useAdminMutation } from "@/hooks/useAdminMutation";
import { STORE_OPTIONS } from "@/shared/labels";
import { all, contains, either, oneOf } from "@/shared/query";
import { useUIStore } from "@/store/uiStore";
import { StoreCard } from "./StoreCard";
import { StoreDetails } from "./StoreDetails";
import { StoreForm } from "./StoreForm";
import { STORE_COLUMNS } from "./storeTable";
import { NEW_STORE, type StoreRow, loadStores, lockedOwnerIds } from "./store";

const GROUPS: FilterGroup[] = [
  { id: "status", label: "Store status", options: STORE_OPTIONS.filter(({ value }) => value !== "REJECTED") },
];

const NO_ACTIONS: RowAction[] = [];

/** A locked store is one whose owner's account is locked. */
const filterOf = (search: string, status: string[] = [], lockedOwners: number[] = []) =>
  all([
    contains(["name"], search),
    either([
      oneOf(
        "status",
        status.filter((s) => s !== "LOCKED"),
      ),
      status.includes("LOCKED") ? (lockedOwners.length ? `ownerId in [${lockedOwners.join(",")}]` : "id:0") : "",
    ]),
  ]);

export function RestaurantsScreen() {
  const [search, setSearch] = useState("");
  const filters = useFilters(GROUPS);
  const wantsLocked = !!filters.values.status?.includes("LOCKED");
  const locked = useQuery({ queryKey: ["admin-locked-owners"], queryFn: lockedOwnerIds, enabled: wantsLocked });
  const list = useAdminList("admin-restaurants", loadStores, {
    size: 15,
    sort: "id,desc",
    filter: filterOf(search, filters.values.status, locked.data),
    isEnabled: !wantsLocked || !locked.isPending,
  });

  const actions = useItemSheet<Restaurant>(list.rows[0], 2500);
  const details = useItemSheet<Restaurant>(list.rows[0], 3500);
  const form = useItemSheet<StoreRow>(NEW_STORE, 2000, { isKeyed: true });
  /** The row as it is now, also after it was changed. */
  const latest = (item: Restaurant | null) => list.rows.find(({ id }) => id === item?.id) ?? item;

  const { confirm } = useSwipeConfirmation();
  const lock = useAccountLock(["admin-restaurants", "admin-locked-owners"], "store owner");
  const { run: remove } = useAdminMutation((id: number) => restaurantApi.deleteRestaurant(id), {
    refreshes: ["admin-restaurants", "admin-dashboard"],
    success: { title: "Store deleted" },
  });

  // The dashboard has a button to add a store
  const isVisible = useIsPageVisible();
  const wantsNew = useUIStore((s) => s.wantsNewStore);
  const { open: openForm } = form;
  useEffect(() => {
    if (!isVisible || !wantsNew) return;
    useUIStore.getState().setWantsNewStore(false);
    openForm(NEW_STORE);
  }, [isVisible, openForm, wantsNew]);

  const store = latest(actions.item);
  const { open: openDetails } = details;
  const { open: openActions } = actions;
  const actionsOf = (store: Restaurant): RowAction[] => {
    const owner = store.owner;
    const isActive = owner?.isActive !== false;
    return [
      { icon: Eye, label: "View profile", onPress: () => openDetails(store) },
      { icon: Pencil, label: "Edit", tone: "lime", onPress: () => openForm(store) },
      ...(owner
        ? [
            {
              icon: isActive ? Lock : LockOpen,
              label: isActive ? "Lock owner" : "Unlock owner",
              tone: isActive ? ("amber" as const) : ("lime" as const),
              onPress: () => lock({ id: owner.id, name: owner.name, isActive }),
            },
          ]
        : []),
      {
        icon: Trash2,
        label: "Delete store",
        isDanger: true,
        onPress: () =>
          confirm({
            title: "Delete the store?",
            description: `"${store.name}" will be removed from the system. This cannot be undone.`,
            confirmText: "Slide to delete",
            type: "danger",
            onConfirm: async () => {
              await remove(Number(store.id));
            },
          }),
      },
    ];
  };
  const latestActions = useRef(actionsOf);
  latestActions.current = actionsOf;
  const table = useMemo<TableOptions<Restaurant>>(
    () => ({
      columns: STORE_COLUMNS,
      // The profile opens with a tap on the row
      actions: (item) => latestActions.current(item).slice(1),
      actionCount: 3,
      onPress: openDetails,
    }),
    [openDetails],
  );
  const renderItem = useCallback(
    (item: Restaurant) => <StoreCard store={item} onPress={openDetails} onMore={openActions} />,
    [openActions, openDetails],
  );

  return (
    <>
      <ListPage
        title="Stores"
        noun="store"
        icon={Store}
        list={list}
        renderItem={renderItem}
        search={search}
        onSearch={setSearch}
        searchPlaceholder="Search store name"
        filters={filters}
        table={table}
        actions={[{ icon: Plus, label: "Add Store", onPress: () => openForm(NEW_STORE), isMain: true }]}
      />
      <ActionSheet sheet={actions} title={store?.name ?? ""} actions={store ? actionsOf(store) : NO_ACTIONS} />
      <StoreDetails sheet={details} store={latest(details.item)} onEdit={openForm} />
      {(form.isPrepared || form.isInUse) && form.item ? (
        <StoreForm key={`${form.session}-${form.item.id}`} sheet={form} store={form.item} />
      ) : null}
    </>
  );
}
