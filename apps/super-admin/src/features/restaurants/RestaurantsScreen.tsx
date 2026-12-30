import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { restaurantApi } from "@repo/api";
import { ItemSheet, useIsPageVisible, useItemSheetHandle } from "@repo/app-ui";
import type { Restaurant } from "@repo/types";
import {
  Check,
  Eye,
  Lock,
  LockOpen,
  Pencil,
  Plus,
  Store,
  Trash2,
  useSwipeConfirmation,
  UtensilsCrossed,
  X,
} from "@repo/ui";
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
import { FoodTypesSheet } from "./FoodTypesSheet";
import { RejectSheet } from "./RejectSheet";
import { StoreCard } from "./StoreCard";
import { StoreDetails } from "./StoreDetails";
import { StoreForm } from "./StoreForm";
import { STORE_COLUMNS } from "./storeTable";
import { NEW_STORE, type StoreRow, loadStores, lockedOwnerIds } from "./store";

const GROUPS: FilterGroup[] = [{ id: "status", label: "Store status", options: STORE_OPTIONS }];

const NO_ACTIONS: RowAction[] = [];
/** That sheet is about none of the rows. */
const TYPES = { id: 0 } as const;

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

  const { handle: actionsSheet, open: openActions } = useItemSheetHandle<Restaurant>();
  const { handle: detailsSheet, open: openDetails } = useItemSheetHandle<Restaurant>();
  const { handle: formSheet, open: openForm } = useItemSheetHandle<StoreRow>();
  const { handle: typesSheet, open: openTypes } = useItemSheetHandle<{ id: 0 }>();
  const { handle: rejectSheet, open: openReject } = useItemSheetHandle<Restaurant>();
  /** The row as it is now, also after it was changed. */
  const latest = (item: Restaurant | null) => list.rows.find(({ id }) => id === item?.id) ?? item;

  const { confirm } = useSwipeConfirmation();
  const lock = useAccountLock(["admin-restaurants", "admin-locked-owners"], "store owner");
  const { run: remove } = useAdminMutation((id: number) => restaurantApi.deleteRestaurant(id), {
    refreshes: ["admin-restaurants", "admin-dashboard"],
    success: { title: "Store deleted" },
  });
  const { run: approve } = useAdminMutation((id: number) => restaurantApi.approveRestaurant(id), {
    refreshes: ["admin-restaurants", "admin-dashboard"],
    success: { title: "Store approved", description: "Its owner can open it now." },
  });
  const { run: reject, isPending: isRejecting } = useAdminMutation(
    ({ id, reason }: { id: number; reason: string }) => restaurantApi.rejectRestaurant(id, reason),
    {
      refreshes: ["admin-restaurants", "admin-dashboard"],
      success: { title: "Store rejected", description: "Its owner has been told why." },
    },
  );
  const askToApprove = (store: Restaurant) =>
    confirm({
      title: "Approve the store?",
      description: `"${store.name}" can open and take orders from then on.`,
      confirmText: "Slide to approve",
      type: "success",
      onConfirm: async () => {
        await approve(Number(store.id));
      },
    });

  // The dashboard has a button to add a store
  const isVisible = useIsPageVisible();
  const wantsNew = useUIStore((s) => s.wantsNewStore);
  useEffect(() => {
    if (!isVisible || !wantsNew) return;
    useUIStore.getState().setWantsNewStore(false);
    openForm(NEW_STORE);
  }, [isVisible, openForm, wantsNew]);

  const actionsOf = (store: Restaurant): RowAction[] => {
    const owner = store.owner;
    const isActive = owner?.isActive !== false;
    return [
      { icon: Eye, label: "View profile", onPress: () => openDetails(store) },
      ...(store.status === "PENDING"
        ? [
            { icon: Check, label: "Approve", tone: "lime" as const, onPress: () => askToApprove(store) },
            { icon: X, label: "Reject", tone: "amber" as const, onPress: () => openReject(store) },
          ]
        : []),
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
      // The profile opens with a tap on the row. A store that waits has more to do than there is room for
      actions: (item) => latestActions.current(item).slice(1, 4),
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
        actions={[
          { icon: UtensilsCrossed, label: "Food types", onPress: () => openTypes(TYPES) },
          { icon: Plus, label: "Add Store", onPress: () => openForm(NEW_STORE), isMain: true },
        ]}
      />
      <ItemSheet handle={actionsSheet} first={list.rows[0]} delay={2500}>
        {(sheet) => {
          const store = latest(sheet.item);
          return (
            <ActionSheet sheet={sheet} title={store?.name ?? ""} actions={store ? actionsOf(store) : NO_ACTIONS} />
          );
        }}
      </ItemSheet>
      <ItemSheet handle={detailsSheet} first={list.rows[0]} delay={3500} isInstant>
        {(sheet) => (
          <StoreDetails
            sheet={sheet}
            store={latest(sheet.item)}
            onEdit={openForm}
            onApprove={askToApprove}
            onReject={openReject}
          />
        )}
      </ItemSheet>
      <ItemSheet handle={rejectSheet} first={null} delay={0} isKeyed>
        {(sheet, key) =>
          sheet.item ? (
            <RejectSheet
              key={key}
              sheet={sheet}
              store={sheet.item}
              isSaving={isRejecting}
              onReject={(reason) => reject({ id: Number(sheet.item!.id), reason })}
            />
          ) : null
        }
      </ItemSheet>
      <ItemSheet handle={typesSheet} first={TYPES} delay={4500} isKeyed>
        {(sheet, key) => (sheet.isPrepared || sheet.isInUse ? <FoodTypesSheet key={key} sheet={sheet} /> : null)}
      </ItemSheet>
      <ItemSheet handle={formSheet} first={NEW_STORE} delay={2000} isKeyed>
        {(sheet, formKey) =>
          (sheet.isPrepared || sheet.isInUse) && sheet.item ? (
            <StoreForm key={formKey} sheet={sheet} store={sheet.item} />
          ) : null
        }
      </ItemSheet>
    </>
  );
}
