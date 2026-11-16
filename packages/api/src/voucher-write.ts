import type { Voucher } from "../../types/src";

export type VoucherFormInput = Partial<Voucher> & {
  restaurantIds?: number[];
  applyToAll?: boolean;
  adjustment?: number;
};

/** The PUT stock field is a signed delta; counters and response summaries are never write inputs. */
export function toVoucherWriteRequest(form: VoucherFormInput, editing: boolean) {
  const ids = form.applyToAll === true ? [] : (form.restaurantIds ?? form.restaurants?.map((r) => Number(r.id)));
  if (form.applyToAll === false && !ids?.length)
    throw new RangeError("Select at least one restaurant for a restricted voucher");
  if (
    ids &&
    (ids.length > 1000 || new Set(ids).size !== ids.length || ids.some((id) => !Number.isSafeInteger(id) || id <= 0))
  )
    throw new RangeError("Restaurant IDs must be positive and distinct");
  const quantity = editing ? (form.adjustment ?? 0) : form.totalQuantity;
  if (
    quantity != null &&
    (!Number.isInteger(quantity) || Math.abs(quantity) > 2147483647 || (!editing && quantity < 0))
  )
    throw new RangeError("Voucher quantity must be a valid integer");
  if (editing && (!Number.isSafeInteger(form.id) || (form.id ?? 0) <= 0))
    throw new RangeError("Voucher ID is required for an update");
  return {
    ...(editing ? { id: form.id } : {}),
    code: form.code,
    description: form.description,
    discountType: form.discountType,
    discountValue: form.discountValue,
    minOrderValue: form.minOrderValue,
    maxDiscountAmount: form.maxDiscountAmount,
    usageLimitPerUser: form.usageLimitPerUser,
    startDate: form.startDate || undefined,
    endDate: form.endDate || undefined,
    totalQuantity: quantity,
    active: form.active,
    restaurantIds: ids,
  };
}
