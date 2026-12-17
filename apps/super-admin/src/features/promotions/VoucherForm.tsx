import React, { useState } from "react";
import { View, useWindowDimensions } from "react-native";
import { toVoucherWriteRequest, voucherApi } from "@repo/api";
import { useIsTablet } from "@repo/app-ui";
import { DiscountType, type Voucher } from "@repo/types";
import { BadgePercent, CalendarDays, Info, Save, Store, useSwipeConfirmation } from "@repo/ui";
import {
  AmountField,
  Button,
  Card,
  ChoiceField,
  count,
  DateTimeField,
  Sheet,
  type SheetState,
  StepperField,
  TextField,
  thousands,
} from "@repo/app-ui/kit";
import { useAdminMutation } from "@/hooks/useAdminMutation";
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

/** The window of a tablet, and how wide the screen has to be for two things next to each other in it. */
const WINDOW = 960;
const ROOM_FOR_TWO = 800;

const errorsOf = (form: Values) => ({
  code: form.code.trim() ? undefined : "Enter the campaign code",
  discountValue:
    form.discountType === DiscountType.FREESHIP
      ? undefined
      : form.discountValue <= 0
        ? "Enter a discount above 0"
        : form.discountType === DiscountType.PERCENTAGE && form.discountValue > 100
          ? "At most 100%"
          : undefined,
  startDate: toUtc(form.startDate) ? undefined : "Choose the start",
  endDate: !toUtc(form.endDate)
    ? "Choose the end"
    : endAfter(form.startDate, form.endDate) === form.endDate
      ? undefined
      : "Must be after the start",
  stores: form.applyToAll || form.restaurantIds.length ? undefined : "Choose at least one store",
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
      success: { title: old ? "Campaign updated" : "Campaign created", description: form.code.trim() },
    },
  );

  const submit = () => {
    setWasTried(true);
    if (!isValid) return tellIncomplete();
    confirm({
      title: old ? "Update the campaign?" : "Create a new campaign?",
      description: old
        ? `${form.code} will change right away.`
        : `${form.code} will be active as soon as it is created.`,
      confirmText: old ? "Slide to update" : "Slide to create",
      type: "success",
      onConfirm: async () => {
        if (await save(form)) sheet.close();
      },
    });
  };

  const isPercent = form.discountType === DiscountType.PERCENTAGE;
  const screen = useWindowDimensions();
  const isWide = useIsTablet() && screen.width >= ROOM_FOR_TWO;
  const half = isWide ? "flex-1" : "";
  return (
    <Sheet
      sheet={sheet}
      title={old ? "Edit Campaign" : "New Campaign"}
      isForm
      maxWidth={isWide ? WINDOW : undefined}
      footer={
        <Button
          label={old ? "Save changes" : "Create campaign"}
          icon={Save}
          isLoading={isPending}
          disabled={!!old && form === initial}
          onPress={submit}
        />
      }
    >
      <View className={isWide ? "flex-row gap-3" : "gap-3"}>
        <View className={half}>
          <Ticket {...form} totalQuantity={total} isTall={isWide} />
        </View>
        <View className={half}>
          <Card title="General Info" icon={Info} isTall={isWide}>
            <View className="gap-5">
              <TextField
                label="Campaign code"
                isRequired
                value={form.code}
                onChangeText={(code) => set({ code: code.toUpperCase().replace(/\s/g, "") })}
                placeholder="EATZYFLASH24"
                autoCapitalize="characters"
                autoCorrect={false}
                error={shown.code}
              />
              <TextField
                label="Description"
                value={form.description}
                onChangeText={(description) => set({ description })}
                placeholder="What it gives, and the conditions"
                multiline
              />
            </View>
          </Card>
        </View>
      </View>

      <Card title="Discount" icon={BadgePercent}>
        <View className="gap-5">
          <ChoiceField
            label="Discount type"
            options={DISCOUNT_OPTIONS}
            value={form.discountType}
            disabled={!!old}
            onChange={(discountType) =>
              set({ discountType, ...(discountType === form.discountType ? {} : { discountValue: 0 }) })
            }
            hint={old ? "The type of an existing campaign cannot be changed." : undefined}
          />
          {form.discountType === DiscountType.FREESHIP ? null : (
            <AmountField
              label="Discount value"
              isRequired
              value={form.discountValue}
              onChange={(discountValue) => set({ discountValue })}
              unit={isPercent ? "%" : "đ"}
              error={shown.discountValue}
            />
          )}
          {isPercent ? (
            <AmountField
              label="Maximum discount"
              value={form.maxDiscountAmount}
              onChange={(maxDiscountAmount) => set({ maxDiscountAmount })}
            />
          ) : null}
          <AmountField
            label="Minimum order value"
            value={form.minOrderValue}
            onChange={(minOrderValue) => set({ minOrderValue })}
          />
        </View>
      </Card>

      <Card title="Where It Applies" icon={Store}>
        <View className="gap-5">
          <ChoiceField
            label="Valid at"
            options={[
              { value: "all", label: "All stores" },
              { value: "some", label: "Selected stores" },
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

      <Card title="Time and Quantity" icon={CalendarDays}>
        <View className="gap-5">
          <View className={isWide ? "flex-row items-start gap-4" : "gap-5"}>
            <View className={half}>
              <DateTimeField
                label="Start"
                isRequired
                value={form.startDate}
                onChange={(startDate) => set({ startDate, endDate: endAfter(startDate, form.endDate) })}
                error={shown.startDate}
              />
            </View>
            <View className={half}>
              <DateTimeField
                label="End"
                isRequired
                value={form.endDate}
                onChange={(endDate) => set({ endDate })}
                error={toUtc(form.startDate) && toUtc(form.endDate) ? errors.endDate : shown.endDate}
              />
            </View>
          </View>
          <View className={isWide ? "flex-row items-start gap-4" : "gap-5"}>
            <View className={half}>
              {old ? (
                <StepperField
                  label="Add or remove uses"
                  value={form.adjustment}
                  onChange={(adjustment) => set({ adjustment })}
                  min={-(old.remainingQuantity ?? 0)}
                  step={10}
                  hint={`${count(old.remainingQuantity ?? 0, "use")} left. New total: ${thousands(total)}.`}
                />
              ) : (
                <StepperField
                  label="Total quantity"
                  value={form.totalQuantity}
                  onChange={(totalQuantity) => set({ totalQuantity })}
                  min={1}
                  step={10}
                />
              )}
            </View>
            <View className={half}>
              <StepperField
                label="Uses per customer"
                value={form.usageLimitPerUser}
                onChange={(usageLimitPerUser) => set({ usageLimitPerUser })}
                min={1}
              />
            </View>
          </View>
        </View>
      </Card>
    </Sheet>
  );
}
