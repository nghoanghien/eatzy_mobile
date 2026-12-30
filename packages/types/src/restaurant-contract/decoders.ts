import type {
  AccountResult,
  Decoder,
  LoginResult,
  Page,
  RestaurantDto,
  RestaurantOrderDto,
  SessionUser,
} from "./contracts";
import { invalidResponse, isRecord } from "./errors";

export const positiveId = (value: unknown): value is number =>
  typeof value === "number" && Number.isSafeInteger(value) && value > 0;
const number = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value);

export const decodeUser: Decoder<SessionUser> = (value) => {
  if (
    !isRecord(value) ||
    !positiveId(value.id) ||
    typeof value.email !== "string" ||
    typeof value.name !== "string" ||
    !isRecord(value.role) ||
    !positiveId(value.role.id) ||
    typeof value.role.name !== "string" ||
    !(value.phone === undefined || typeof value.phone === "string")
  )
    invalidResponse();
  return {
    id: value.id,
    email: value.email,
    name: value.name,
    role: { id: value.role.id, name: value.role.name },
    ...(typeof value.phone === "string" ? { phone: value.phone } : {}),
  };
};
export const decodeLogin: Decoder<LoginResult> = (value) => {
  if (
    !isRecord(value) ||
    typeof value.access_token !== "string" ||
    !value.access_token.trim() ||
    (value.refresh_token !== undefined &&
      typeof value.refresh_token !== "string")
  )
    invalidResponse();
  return { access_token: value.access_token, user: decodeUser(value.user) };
};
export const decodeAccount: Decoder<AccountResult> = (value) => {
  if (!isRecord(value)) invalidResponse();
  return { user: decodeUser(value.user) };
};
export const decodeVoid: Decoder<void> = (value) => {
  if (value !== undefined && value !== null) invalidResponse();
};
function decodeRestaurantFields(value: unknown, requireStatus: boolean) {
  if (
    !isRecord(value) ||
    !positiveId(value.id) ||
    !["name", "slug", "address"].every(
      (key) => typeof value[key] === "string",
    ) ||
    (requireStatus && typeof value.status !== "string") ||
    (value.status !== undefined && typeof value.status !== "string")
  )
    invalidResponse();
  const result: Record<string, unknown> = {
    id: value.id,
    name: value.name,
    slug: value.slug,
    address: value.address,
  };
  for (const key of [
    "status",
    "description",
    "contactPhone",
    "avatarUrl",
    "coverImageUrl",
    "schedule",
    "rejectionReason",
  ]) {
    if (value[key] !== undefined) {
      if (typeof value[key] !== "string") invalidResponse();
      result[key] = value[key];
    }
  }
  for (const key of [
    "latitude",
    "longitude",
    "commissionRate",
    "averageRating",
    "distance",
    "oneStarCount",
    "twoStarCount",
    "threeStarCount",
    "fourStarCount",
    "fiveStarCount",
  ]) {
    const field = value[key];
    if (field !== undefined) {
      if (
        !number(field) ||
        (key === "latitude" && Math.abs(field) > 90) ||
        (key === "longitude" && Math.abs(field) > 180) ||
        (key.endsWith("StarCount") &&
          (!Number.isSafeInteger(field) || field < 0))
      )
        invalidResponse();
      result[key] = field;
    }
  }
  for (const key of ["owner", "restaurantTypes"]) {
    const field = value[key];
    if (field !== undefined) {
      if (
        !isRecord(field) ||
        !positiveId(field.id) ||
        typeof field.name !== "string"
      )
        invalidResponse();
      result[key] = { id: field.id, name: field.name };
    }
  }
  return result;
}
export const decodeRestaurant: Decoder<RestaurantDto> = (value) =>
  decodeRestaurantFields(value, true) as RestaurantDto;
export const decodeStoreTypes: Decoder<{ id: number; name: string }[]> = (value) => {
  if (!isRecord(value) || !Array.isArray(value.result)) invalidResponse();
  return value.result.map((row: unknown) => {
    if (!isRecord(row) || !positiveId(row.id) || typeof row.name !== "string") invalidResponse();
    return { id: row.id, name: row.name };
  });
};
export const decodeRestaurantMutation: Decoder<
  import("./web-wire").ResRestaurantDTO
> = (value) =>
  decodeRestaurantFields(value, false) as import("./web-wire").ResRestaurantDTO;

// Validate the DTO fields consumed by the existing order mapper before it sees
// a response. Keep the raw workflow/status and optional settlement at the wire boundary.
function isOrder(value: unknown): value is RestaurantOrderDto {
  if (
    !isRecord(value) ||
    !positiveId(value.id) ||
    !isRecord(value.customer) ||
    !positiveId(value.customer.id) ||
    typeof value.customer.name !== "string" ||
    !isRecord(value.restaurant) ||
    !positiveId(value.restaurant.id) ||
    typeof value.restaurant.name !== "string" ||
    typeof value.orderStatus !== "string" ||
    typeof value.deliveryAddress !== "string" ||
    !number(value.deliveryLatitude) ||
    !number(value.deliveryLongitude) ||
    !number(value.subtotal) ||
    !number(value.deliveryFee) ||
    !number(value.totalAmount) ||
    typeof value.paymentMethod !== "string" ||
    typeof value.paymentStatus !== "string" ||
    typeof value.createdAt !== "string" ||
    !Number.isFinite(Date.parse(value.createdAt)) ||
    !Array.isArray(value.orderItems)
  )
    return false;
  for (const key of ["restaurantCommissionAmount", "restaurantNetEarning"]) {
    if (!(value[key] === undefined || number(value[key]))) return false;
  }
  for (const key of [
    "assignedAt",
    "preparingAt",
    "deliveredAt",
    "driverOfferExpiresAt",
  ]) {
    if (!(
      value[key] === undefined ||
      (key === "driverOfferExpiresAt" && value[key] === null) ||
      (typeof value[key] === "string" &&
        Number.isFinite(Date.parse(value[key])))
    ))
      return false;
  }
  for (const key of [
    "workflowStatus",
    "specialInstructions",
    "cancellationReason",
  ]) {
    if (!(value[key] === undefined || typeof value[key] === "string"))
      return false;
  }
  for (const key of ["discountAmount", "distance"]) {
    if (!(value[key] === undefined || number(value[key]))) return false;
  }
  if (!(
    value.customer.phoneNumber === undefined ||
    typeof value.customer.phoneNumber === "string"
  ))
    return false;
  if (
    value.driver !== undefined &&
    (!isRecord(value.driver) ||
      !positiveId(value.driver.id) ||
      typeof value.driver.name !== "string" ||
      !["phoneNumber", "vehicleLicensePlate"].every(
        (key) =>
          value.driver &&
          isRecord(value.driver) &&
          (value.driver[key] === undefined ||
            typeof value.driver[key] === "string"),
      ))
  )
    return false;
  if (
    value.vouchers !== undefined &&
    (!Array.isArray(value.vouchers) ||
      !value.vouchers.every(
        (voucher) =>
          isRecord(voucher) &&
          positiveId(voucher.id) &&
          typeof voucher.code === "string",
      ))
  )
    return false;
  return value.orderItems.every(
    (item) =>
      isRecord(item) &&
      positiveId(item.id) &&
      isRecord(item.dish) &&
      positiveId(item.dish.id) &&
      typeof item.dish.name === "string" &&
      number(item.dish.price) &&
      positiveId(item.quantity) &&
      number(item.priceAtPurchase) &&
      (item.orderItemOptions === undefined ||
        (Array.isArray(item.orderItemOptions) &&
          item.orderItemOptions.every(
            (option) =>
              isRecord(option) &&
              positiveId(option.id) &&
              isRecord(option.menuOption) &&
              positiveId(option.menuOption.id) &&
              typeof option.menuOption.name === "string" &&
              number(option.menuOption.priceAdjustment),
          ))),
  );
}
export const decodeOrder: Decoder<RestaurantOrderDto> = (value) => {
  if (!isOrder(value)) invalidResponse();
  return value;
};
export function decodePage<T>(decode: Decoder<T>): Decoder<Page<T>> {
  return (value) => {
    if (
      !isRecord(value) ||
      !isRecord(value.meta) ||
      !Array.isArray(value.result)
    )
      invalidResponse();
    const { page, pageSize, pages, total } = value.meta;
    if (
      !positiveId(page) ||
      !positiveId(pageSize) ||
      pageSize > 100 ||
      !number(pages) ||
      !Number.isInteger(pages) ||
      pages < 0 ||
      !number(total) ||
      !Number.isSafeInteger(total) ||
      total < 0 ||
      pages !== Math.ceil(total / pageSize) ||
      value.result.length > pageSize
    )
      invalidResponse();
    return {
      meta: { page, pageSize, pages, total },
      result: value.result.map(decode),
    };
  };
}
