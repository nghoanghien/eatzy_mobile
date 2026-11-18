import React, { useState } from "react";
import { View } from "react-native";
import { toVoucherWriteRequest, voucherApi } from "@repo/api";
import { DiscountType, type Voucher } from "@repo/types";
import { useSwipeConfirmation } from "@repo/ui";
import { Button } from "@/components/Button";
import { Card } from "@/components/Details";
import { AmountField, ChoiceField, DateTimeField, StepperField, TextField } from "@/components/Fields";
import { Sheet, type SheetState } from "@/components/Sheet";
import { useAdminMutation } from "@/hooks/useAdminMutation";
import { thousands } from "@/shared/format";
import { tellIncomplete } from "@/shared/tell";
import { StorePicker } from "./StorePicker";
import { Ticket } from "./Ticket";
import { DISCOUNT_OPTIONS, endAfter, toLocal, toUtc } from "./voucher";

export type VoucherRow = Voucher | { id: 0 };
export const NEW_VOUCHER: VoucherRow = { id: 0 };
const isVoucher = (row: VoucherRow): row is Voucher => row.id !== 0;

const valuesOf = (row: VoucherRow) => {
  const old = isVoucher(row) ? row : null;
  return {
    code: old?.code ?? "",
    description: old?.description ?? "",
    discountType: old?.discountType ?? DiscountType.PERCENTAGE,
    discountValue: old?.discountValue ?? 0,
    maxDiscountAmount: old?.maxDiscountAmount ?? 0,
    minOrderValue: old?.minOrderValue ?? 0,
    startDate: toLocal(old?.startDate),
    endDate: toLocal(old?.endDate),
    usageLimitPerUser: old?.usageLimitPerUser ?? 1,
    totalQuantity: old?.totalQuantity ?? 100,
    adjustment: 0,
    applyToAll: !old?.restaurants?.length,
    restaurantIds: old?.restaurants?.map(({ id }) => Number(id)) ?? [],
  };
};
type Values = ReturnType<typeof valuesOf>;

const errorsOf = (form: Values) => ({
  code: form.code.trim() ? undefined : "Nhập mã chiến dịch",
  discountValue:
    form.discountType === DiscountType.FREESHIP
      ? undefined
      : form.discountValue <= 0
        ? "Nhập mức giảm lớn hơn 0"
        : form.discountType === DiscountType.PERCENTAGE && form.discountValue > 100
          ? "Không quá 100%"
          : undefined,
  startDate: toUtc(form.startDate) ? undefined : "Chọn lúc bắt đầu",
  endDate: !toUtc(form.endDate)
    ? "Chọn lúc kết thúc"
    : endAfter(form.startDate, form.endDate) === form.endDate
      ? undefined
      : "Phải sau lúc bắt đầu",
  stores: form.applyToAll || form.restaurantIds.length ? undefined : "Chọn ít nhất một cửa hàng",
});

export function VoucherForm({ sheet, voucher }: { sheet: SheetState; voucher: VoucherRow }) {
  const [initial] = useState(() => valuesOf(voucher));
  const [form, setForm] = useState(initial);
  const [wasTried, setWasTried] = useState(false);
  const { confirm } = useSwipeConfirmation();
  const old = isVoucher(voucher) ? voucher : null;
  const set = (change: Partial<Values>) => setForm((now) => ({ ...now, ...change }));
  const errors = errorsOf(form);
  const isValid = !Object.values(errors).some(Boolean);
  const shown = wasTried ? errors : ({} as Partial<typeof errors>);
  const total = form.totalQuantity + form.adjustment;

  const { run: save, isPending } = useAdminMutation(
    async (values: Values) => {
      const data = toVoucherWriteRequest(
        {
          ...old,
          ...values,
          id: old?.id,
          code: values.code.trim(),
          active: old?.active ?? true,
          startDate: toUtc(values.startDate),
          endDate: toUtc(values.endDate),
        },
        !!old,
      );
      await (old ? voucherApi.updateVoucher(data) : voucherApi.createVoucher(data));
    },
    {
      refreshes: ["admin-vouchers"],
      success: { title: old ? "Đã cập nhật chiến dịch" : "Đã tạo chiến dịch", description: form.code.trim() },
    },
  );

  const submit = () => {
    setWasTried(true);
    if (!isValid) return tellIncomplete();
    confirm({
      title: old ? "Cập nhật chiến dịch?" : "Tạo chiến dịch mới?",
      description: old
        ? `Thông tin của mã ${form.code} sẽ thay đổi ngay.`
        : `Mã ${form.code} sẽ được kích hoạt ngay khi tạo xong.`,
      confirmText: old ? "Trượt để cập nhật" : "Trượt để tạo",
      type: "success",
      onConfirm: async () => {
        if (await save(form)) sheet.close();
      },
    });
  };

  const isPercent = form.discountType === DiscountType.PERCENTAGE;
  return (
    <Sheet
      sheet={sheet}
      title={old ? "Sửa chiến dịch" : "Chiến dịch mới"}
      note={old ? `Mã #${old.id}` : "Khuyến mãi cho khách hàng của Eatzy"}
      isForm
      footer={
        <>
          <Button look="plain" label="Hủy" isWide={false} onPress={sheet.close} />
          <Button
            label={old ? "Lưu thay đổi" : "Tạo chiến dịch"}
            isLoading={isPending}
            disabled={!!old && form === initial}
            onPress={submit}
          />
        </>
      }
    >
      <Ticket {...form} totalQuantity={total} />

      <Card title="Thông tin chung">
        <View className="gap-5">
          <TextField
            label="Mã chiến dịch"
            isRequired
            value={form.code}
            onChangeText={(code) => set({ code: code.toUpperCase().replace(/\s/g, "") })}
            placeholder="EATZYFLASH24"
            autoCapitalize="characters"
            autoCorrect={false}
            error={shown.code}
          />
          <TextField
            label="Mô tả"
            value={form.description}
            onChangeText={(description) => set({ description })}
            placeholder="Nội dung và điều kiện áp dụng"
            multiline
          />
        </View>
      </Card>

      <Card title="Mức giảm">
        <View className="gap-5">
          <ChoiceField
            label="Loại giảm giá"
            options={DISCOUNT_OPTIONS}
            value={form.discountType}
            disabled={!!old}
            onChange={(discountType) =>
              set({ discountType, ...(discountType === form.discountType ? {} : { discountValue: 0 }) })
            }
            hint={old ? "Không đổi được loại của chiến dịch đã tạo." : undefined}
          />
          {form.discountType === DiscountType.FREESHIP ? null : (
            <AmountField
              label="Giá trị giảm"
              isRequired
              value={form.discountValue}
              onChange={(discountValue) => set({ discountValue })}
              unit={isPercent ? "%" : "đ"}
              error={shown.discountValue}
            />
          )}
          {isPercent ? (
            <AmountField
              label="Giảm tối đa"
              value={form.maxDiscountAmount}
              onChange={(maxDiscountAmount) => set({ maxDiscountAmount })}
            />
          ) : null}
          <AmountField
            label="Giá trị đơn tối thiểu"
            value={form.minOrderValue}
            onChange={(minOrderValue) => set({ minOrderValue })}
          />
        </View>
      </Card>

      <Card title="Phạm vi áp dụng">
        <View className="gap-5">
          <ChoiceField
            label="Dùng được ở"
            options={[
              { value: "all", label: "Toàn hệ thống" },
              { value: "some", label: "Cửa hàng chọn riêng" },
            ]}
            value={form.applyToAll ? "all" : "some"}
            onChange={(scope) => set({ applyToAll: scope === "all" })}
            error={shown.stores}
          />
          {form.applyToAll ? null : (
            <StorePicker ids={form.restaurantIds} onChange={(restaurantIds) => set({ restaurantIds })} />
          )}
        </View>
      </Card>

      <Card title="Thời gian và số lượng">
        <View className="gap-5">
          <DateTimeField
            label="Bắt đầu"
            isRequired
            value={form.startDate}
            onChange={(startDate) => set({ startDate, endDate: endAfter(startDate, form.endDate) })}
            error={shown.startDate}
          />
          <DateTimeField
            label="Kết thúc"
            isRequired
            value={form.endDate}
            onChange={(endDate) => set({ endDate })}
            error={toUtc(form.startDate) && toUtc(form.endDate) ? errors.endDate : shown.endDate}
          />
          {old ? (
            <StepperField
              label="Thêm hoặc bớt số lượng"
              value={form.adjustment}
              onChange={(adjustment) => set({ adjustment })}
              min={-(old.remainingQuantity ?? 0)}
              step={10}
              hint={`Còn ${thousands(old.remainingQuantity ?? 0)} lượt. Tổng mới: ${thousands(total)}.`}
            />
          ) : (
            <StepperField
              label="Tổng số lượng"
              value={form.totalQuantity}
              onChange={(totalQuantity) => set({ totalQuantity })}
              min={1}
              step={10}
            />
          )}
          <StepperField
            label="Lượt dùng của mỗi người"
            value={form.usageLimitPerUser}
            onChange={(usageLimitPerUser) => set({ usageLimitPerUser })}
            min={1}
          />
        </View>
      </Card>
    </Sheet>
  );
}
