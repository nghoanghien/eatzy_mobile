import React, { useCallback, useEffect, useMemo, useState } from "react";
import { restaurantApi } from "@repo/api";
import { useIsPageVisible, useItemSheet } from "@repo/app-ui";
import type { Restaurant } from "@repo/types";
import { Eye, Lock, LockOpen, Pencil, Plus, Store, Trash2, useSwipeConfirmation } from "@repo/ui";
import { ActionSheet, type RowAction } from "@/components/ActionSheet";
import { ListPage } from "@/components/ListPage";
import { useAccountLock } from "@/hooks/useAccountLock";
import { useAdminList, type ListParams } from "@/hooks/useAdminList";
import { useAdminMutation } from "@/hooks/useAdminMutation";
import { useFilters, type FilterGroup } from "@/hooks/useFilters";
import { STORE_OPTIONS } from "@/shared/labels";
import { all, contains, either, oneOf } from "@/shared/query";
import { useUIStore } from "@/store/uiStore";
import { StoreCard } from "./StoreCard";
import { StoreDetails } from "./StoreDetails";
import { StoreForm } from "./StoreForm";
import { NEW_STORE, type StoreRow } from "./store";

const GROUPS: FilterGroup[] = [
  { id: "status", label: "Trạng thái cửa hàng", options: STORE_OPTIONS.filter(({ value }) => value !== "REJECTED") },
];

/** A locked store is one whose owner's account is locked. */
const filterOf = (search: string, status: string[] = []) =>
  all([
    contains(["name"], search),
    either([
      oneOf(
        "status",
        status.filter((s) => s !== "LOCKED"),
      ),
      status.includes("LOCKED") ? "owner.isActive:false" : "",
    ]),
  ]);

const load = (params: ListParams) => restaurantApi.getAllRestaurants(params);

export function RestaurantsScreen() {
  const [search, setSearch] = useState("");
  const filters = useFilters(GROUPS);
  const list = useAdminList("admin-restaurants", load, {
    size: 15,
    sort: "id,desc",
    filter: filterOf(search, filters.values.status),
  });

  const actions = useItemSheet<Restaurant>(list.rows[0], 2500);
  const details = useItemSheet<Restaurant>(list.rows[0], 3500);
  const form = useItemSheet<StoreRow>(null, 0);
  /** The row as it is now, also after it was changed. */
  const latest = (item: Restaurant | null) => list.rows.find(({ id }) => id === item?.id) ?? item;

  const { confirm } = useSwipeConfirmation();
  const lock = useAccountLock(["admin-restaurants"], "đối tác");
  const { run: remove } = useAdminMutation((id: number) => restaurantApi.deleteRestaurant(id), {
    refreshes: ["admin-restaurants", "admin-dashboard"],
    success: { title: "Đã xóa cửa hàng" },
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
  const rowActions = useMemo<RowAction[]>(() => {
    if (!store) return [];
    const owner = store.owner;
    const isActive = owner?.isActive !== false;
    return [
      { icon: Eye, label: "Xem hồ sơ", onPress: () => details.open(store) },
      { icon: Pencil, label: "Chỉnh sửa", onPress: () => openForm(store) },
      ...(owner
        ? [
            {
              icon: isActive ? Lock : LockOpen,
              label: isActive ? "Khóa đối tác" : "Mở khóa đối tác",
              note: `Tài khoản của ${owner.name}`,
              onPress: () => lock({ id: owner.id, name: owner.name, isActive }),
            },
          ]
        : []),
      {
        icon: Trash2,
        label: "Xóa cửa hàng",
        isDanger: true,
        onPress: () =>
          confirm({
            title: "Xóa cửa hàng?",
            description: `"${store.name}" sẽ bị xóa khỏi hệ thống. Thao tác này không hoàn tác được.`,
            confirmText: "Trượt để xóa",
            type: "danger",
            onConfirm: async () => {
              await remove(Number(store.id));
            },
          }),
      },
    ];
  }, [confirm, details, lock, openForm, remove, store]);

  const { open: openDetails } = details;
  const { open: openActions } = actions;
  const renderItem = useCallback(
    (item: Restaurant) => <StoreCard store={item} onPress={openDetails} onMore={openActions} />,
    [openActions, openDetails],
  );

  return (
    <>
      <ListPage
        title="Cửa hàng"
        noun="cửa hàng"
        icon={Store}
        list={list}
        renderItem={renderItem}
        search={search}
        onSearch={setSearch}
        searchPlaceholder="Tìm tên cửa hàng"
        filters={filters}
        actions={[{ icon: Plus, label: "Thêm cửa hàng", onPress: () => openForm(NEW_STORE), isMain: true }]}
      />
      <ActionSheet sheet={actions} title={store?.name ?? ""} actions={rowActions} />
      <StoreDetails sheet={details} store={latest(details.item)} onEdit={openForm} />
      {form.isInUse && form.item ? (
        <StoreForm key={`${form.session}-${form.item.id}`} sheet={form} store={form.item} />
      ) : null}
    </>
  );
}
