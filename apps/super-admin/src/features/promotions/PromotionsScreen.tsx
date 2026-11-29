import React, { useCallback, useMemo, useState } from "react";
import { voucherApi } from "@repo/api";
import { useItemSheet } from "@repo/app-ui";
import type { IBackendRes, ResultPaginationDTO, Voucher } from "@repo/types";
import { Eye, Pause, Pencil, Play, Plus, Ticket, Trash2, useSwipeConfirmation } from "@repo/ui";
import { ActionSheet, type FilterGroup, ListPage, type RowAction, useFilters, vnd } from "@repo/app-ui/kit";
import { useAdminList, type ListParams } from "@/hooks/useAdminList";
import { useAdminMutation } from "@/hooks/useAdminMutation";
import { all, contains, either } from "@/shared/query";
import { VoucherCard, VoucherShimmer } from "./VoucherCard";
import { VoucherDetails } from "./VoucherDetails";
import { NEW_VOUCHER, VoucherForm, type VoucherRow } from "./VoucherForm";
import { DISCOUNT_OPTIONS } from "./voucher";

const GROUPS: FilterGroup[] = [
  {
    id: "active",
    label: "Status",
    kind: "one",
    options: [
      { value: "true", label: "Active" },
      { value: "false", label: "Paused" },
    ],
  },
  { id: "type", label: "Discount type", options: DISCOUNT_OPTIONS },
  {
    id: "minOrder",
    label: "Minimum order from",
    kind: "amount",
    options: [],
    describe: (value) => `Orders from ${vnd(Number(value))}`,
  },
];

const load = (params: ListParams) =>
  voucherApi.getAllVouchers(params) as Promise<IBackendRes<ResultPaginationDTO<Voucher[]>>>;

export function PromotionsScreen() {
  const [search, setSearch] = useState("");
  const filters = useFilters(GROUPS);
  const { active, type, minOrder } = filters.values;
  const list = useAdminList("admin-vouchers", load, {
    size: 15,
    // Those customers can use now come first, and the latest among them
    sort: "active,id,desc",
    filter: all([
      contains(["code", "description"], search),
      active?.[0] ? `active:${active[0]}` : "",
      either((type ?? []).map((value) => `discountType:'${value}'`)),
      minOrder?.[0] ? `minOrderValue >= ${Number(minOrder[0])}` : "",
    ]),
  });

  const actions = useItemSheet<Voucher>(list.rows[0], 4000);
  const details = useItemSheet<Voucher>(list.rows[0], 6000);
  const form = useItemSheet<VoucherRow>(NEW_VOUCHER, 2000, { isKeyed: true });
  const latest = (item: Voucher | null) => list.rows.find(({ id }) => id === item?.id) ?? item;

  const { confirm } = useSwipeConfirmation();
  const { run: toggle } = useAdminMutation((id: number) => voucherApi.toggleVoucherActive(id), {
    refreshes: ["admin-vouchers"],
    success: { title: "Campaign status changed" },
  });
  const { run: remove } = useAdminMutation((id: number) => voucherApi.deleteVoucher(id), {
    refreshes: ["admin-vouchers"],
    success: { title: "Campaign ended", description: "Its usage history is kept." },
  });

  const voucher = latest(actions.item);
  const { open: openDetails } = details;
  const { open: openForm } = form;
  const { open: openActions } = actions;
  const rowActions = useMemo<RowAction[]>(() => {
    if (!voucher) return [];
    const { id, code, active: isActive } = voucher;
    return [
      { icon: Eye, label: "View details", onPress: () => openDetails(voucher) },
      { icon: Pencil, label: "Edit", onPress: () => openForm(voucher) },
      {
        icon: isActive ? Pause : Play,
        label: isActive ? "Pause" : "Resume",
        onPress: () =>
          confirm({
            title: isActive ? "Pause the campaign?" : "Resume the campaign?",
            description: isActive
              ? `Customers will no longer be able to use ${code}.`
              : `Customers can use ${code} right away.`,
            confirmText: isActive ? "Slide to pause" : "Slide to resume",
            type: isActive ? "danger" : "success",
            onConfirm: async () => {
              await toggle(id);
            },
          }),
      },
      {
        icon: Trash2,
        label: "End for good",
        isDanger: true,
        onPress: () =>
          confirm({
            title: "End the campaign for good?",
            description: `${code} will stop working. Its usage history is kept.`,
            confirmText: "Slide to end",
            type: "danger",
            onConfirm: async () => {
              await remove(id);
            },
          }),
      },
    ];
  }, [confirm, openDetails, openForm, remove, toggle, voucher]);

  const renderItem = useCallback(
    (item: Voucher) => <VoucherCard voucher={item} onPress={openDetails} onMore={openActions} />,
    [openActions, openDetails],
  );

  return (
    <>
      <ListPage
        title="Promotions"
        noun="campaign"
        icon={Ticket}
        shimmer={<VoucherShimmer />}
        list={list}
        renderItem={renderItem}
        search={search}
        onSearch={setSearch}
        searchPlaceholder="Search code or description"
        filters={filters}
        actions={[{ icon: Plus, label: "Create campaign", onPress: () => openForm(NEW_VOUCHER), isMain: true }]}
      />
      <ActionSheet sheet={actions} title={voucher?.code ?? ""} actions={rowActions} />
      <VoucherDetails sheet={details} voucher={latest(details.item)} onEdit={openForm} />
      {(form.isPrepared || form.isInUse) && form.item ? (
        <VoucherForm key={`${form.session}-${form.item.id}`} sheet={form} voucher={form.item} />
      ) : null}
    </>
  );
}
