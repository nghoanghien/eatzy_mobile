import React, { useCallback, useMemo, useState } from "react";
import { voucherApi } from "@repo/api";
import { useItemSheet } from "@repo/app-ui";
import type { IBackendRes, ResultPaginationDTO, Voucher } from "@repo/types";
import { Eye, Pause, Pencil, Play, Plus, Ticket, Trash2, useSwipeConfirmation } from "@repo/ui";
import { ActionSheet, type RowAction } from "@/components/ActionSheet";
import { ListPage } from "@/components/ListPage";
import { useAdminList, type ListParams } from "@/hooks/useAdminList";
import { useAdminMutation } from "@/hooks/useAdminMutation";
import { useFilters, type FilterGroup } from "@/hooks/useFilters";
import { vnd } from "@/shared/format";
import { all, contains, either } from "@/shared/query";
import { VoucherCard, VoucherShimmer } from "./VoucherCard";
import { VoucherDetails } from "./VoucherDetails";
import { NEW_VOUCHER, VoucherForm, type VoucherRow } from "./VoucherForm";
import { DISCOUNT_OPTIONS } from "./voucher";

const GROUPS: FilterGroup[] = [
  {
    id: "active",
    label: "Trạng thái",
    kind: "one",
    options: [
      { value: "true", label: "Đang chạy" },
      { value: "false", label: "Tạm dừng" },
    ],
  },
  { id: "type", label: "Loại giảm giá", options: DISCOUNT_OPTIONS },
  {
    id: "minOrder",
    label: "Đơn tối thiểu từ",
    kind: "amount",
    options: [],
    describe: (value) => `Đơn từ ${vnd(Number(value))}`,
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
    filter: all([
      contains(["code", "description"], search),
      active?.[0] ? `active:${active[0]}` : "",
      either((type ?? []).map((value) => `discountType:'${value}'`)),
      minOrder?.[0] ? `minOrderValue >= ${Number(minOrder[0])}` : "",
    ]),
  });

  const actions = useItemSheet<Voucher>(list.rows[0], 4000);
  const details = useItemSheet<Voucher>(list.rows[0], 6000);
  const form = useItemSheet<VoucherRow>(null, 0);
  const latest = (item: Voucher | null) => list.rows.find(({ id }) => id === item?.id) ?? item;

  const { confirm } = useSwipeConfirmation();
  const { run: toggle } = useAdminMutation((id: number) => voucherApi.toggleVoucherActive(id), {
    refreshes: ["admin-vouchers"],
    success: { title: "Đã đổi trạng thái chiến dịch" },
  });
  const { run: remove } = useAdminMutation((id: number) => voucherApi.deleteVoucher(id), {
    refreshes: ["admin-vouchers"],
    success: { title: "Đã ngừng chiến dịch", description: "Lịch sử sử dụng vẫn được giữ lại." },
  });

  const voucher = latest(actions.item);
  const { open: openDetails } = details;
  const { open: openForm } = form;
  const { open: openActions } = actions;
  const rowActions = useMemo<RowAction[]>(() => {
    if (!voucher) return [];
    const { id, code, active: isActive } = voucher;
    return [
      { icon: Eye, label: "Xem chi tiết", onPress: () => openDetails(voucher) },
      { icon: Pencil, label: "Chỉnh sửa", onPress: () => openForm(voucher) },
      {
        icon: isActive ? Pause : Play,
        label: isActive ? "Tạm dừng" : "Chạy lại",
        onPress: () =>
          confirm({
            title: isActive ? "Tạm dừng chiến dịch?" : "Chạy lại chiến dịch?",
            description: isActive ? `Khách sẽ không dùng được mã ${code} nữa.` : `Khách sẽ dùng được mã ${code} ngay.`,
            confirmText: isActive ? "Trượt để tạm dừng" : "Trượt để chạy lại",
            type: isActive ? "danger" : "success",
            onConfirm: async () => {
              await toggle(id);
            },
          }),
      },
      {
        icon: Trash2,
        label: "Ngừng hẳn",
        isDanger: true,
        onPress: () =>
          confirm({
            title: "Ngừng hẳn chiến dịch?",
            description: `Mã ${code} sẽ ngừng hoạt động. Lịch sử sử dụng vẫn được giữ lại.`,
            confirmText: "Trượt để ngừng",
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
        title="Khuyến mãi"
        noun="chiến dịch"
        icon={Ticket}
        shimmer={<VoucherShimmer />}
        list={list}
        renderItem={renderItem}
        search={search}
        onSearch={setSearch}
        searchPlaceholder="Tìm mã, mô tả"
        filters={filters}
        actions={[{ icon: Plus, label: "Tạo chiến dịch", onPress: () => openForm(NEW_VOUCHER), isMain: true }]}
      />
      <ActionSheet sheet={actions} title={voucher?.code ?? ""} actions={rowActions} />
      <VoucherDetails sheet={details} voucher={latest(details.item)} onEdit={openForm} />
      {form.isInUse && form.item ? (
        <VoucherForm key={`${form.session}-${form.item.id}`} sheet={form} voucher={form.item} />
      ) : null}
    </>
  );
}
