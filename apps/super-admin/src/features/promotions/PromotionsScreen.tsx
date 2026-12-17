import React, { useCallback, useMemo, useRef, useState } from "react";
import { voucherApi } from "@repo/api";
import { ItemSheet, useItemSheetHandle } from "@repo/app-ui";
import type { IBackendRes, ResultPaginationDTO, Voucher } from "@repo/types";
import { Eye, Pause, Pencil, Play, Plus, Ticket, Trash2, useSwipeConfirmation } from "@repo/ui";
import {
  ActionSheet,
  type FilterGroup,
  ListPage,
  type RowAction,
  type TableOptions,
  useFilters,
  vnd,
} from "@repo/app-ui/kit";
import { useAdminList, type ListParams } from "@/hooks/useAdminList";
import { useAdminMutation } from "@/hooks/useAdminMutation";
import { all, contains, either } from "@/shared/query";
import { VoucherCard, VoucherShimmer } from "./VoucherCard";
import { VoucherDetails } from "./VoucherDetails";
import { NEW_VOUCHER, VoucherForm, type VoucherRow } from "./VoucherForm";
import { DISCOUNT_OPTIONS } from "./voucher";
import { VOUCHER_COLUMNS } from "./voucherTable";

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

const NO_ACTIONS: RowAction[] = [];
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

  const { handle: actionsSheet, open: openActions } = useItemSheetHandle<Voucher>();
  const { handle: detailsSheet, open: openDetails } = useItemSheetHandle<Voucher>();
  const { handle: formSheet, open: openForm } = useItemSheetHandle<VoucherRow>();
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

  const actionsOf = (voucher: Voucher): RowAction[] => {
    const { id, code, active: isActive } = voucher;
    return [
      { icon: Eye, label: "View details", onPress: () => openDetails(voucher) },
      { icon: Pencil, label: "Edit", tone: "lime", onPress: () => openForm(voucher) },
      {
        icon: isActive ? Pause : Play,
        label: isActive ? "Pause" : "Resume",
        tone: isActive ? "amber" : "lime",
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
  };
  const latestActions = useRef(actionsOf);
  latestActions.current = actionsOf;
  const table = useMemo<TableOptions<Voucher>>(
    () => ({
      columns: VOUCHER_COLUMNS,
      // The details open with a tap on the row
      actions: (item) => latestActions.current(item).slice(1),
      actionCount: 3,
      onPress: openDetails,
    }),
    [openDetails],
  );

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
        table={table}
        actions={[{ icon: Plus, label: "Create campaign", onPress: () => openForm(NEW_VOUCHER), isMain: true }]}
      />
      <ItemSheet handle={actionsSheet} first={list.rows[0]} delay={4000}>
        {(sheet) => {
          const voucher = latest(sheet.item);
          return (
            <ActionSheet
              sheet={sheet}
              title={voucher?.code ?? ""}
              actions={voucher ? actionsOf(voucher) : NO_ACTIONS}
            />
          );
        }}
      </ItemSheet>
      <ItemSheet handle={detailsSheet} first={list.rows[0]} delay={6000} isInstant>
        {(sheet) => <VoucherDetails sheet={sheet} voucher={latest(sheet.item)} onEdit={openForm} />}
      </ItemSheet>
      <ItemSheet handle={formSheet} first={NEW_VOUCHER} delay={2000} isKeyed>
        {(sheet, formKey) =>
          (sheet.isPrepared || sheet.isInUse) && sheet.item ? (
            <VoucherForm key={formKey} sheet={sheet} voucher={sheet.item} />
          ) : null
        }
      </ItemSheet>
    </>
  );
}
