import { schema, strict, text, numeric, fail, isPicture } from "./schema";
import { parseSchedule } from "./schedule";
import { RestaurantApiError } from "./errors";
export type StorePatch = Partial<{
  name: string;
  description: string;
  address: string;
  contactPhone: string;
  latitude: number;
  longitude: number;
  avatarUrl: string;
  coverImageUrl: string;
  schedule: string;
}>;
export const storePatchSchema = schema<StorePatch>((input) => {
  const value = strict(input, [
      "name",
      "description",
      "address",
      "contactPhone",
      "latitude",
      "longitude",
      "avatarUrl",
      "coverImageUrl",
      "schedule",
    ]),
    patch: StorePatch = {};
  for (const key of [
    "name",
    "description",
    "address",
    "contactPhone",
    "avatarUrl",
    "coverImageUrl",
    "schedule",
  ] as const)
    if (value[key] !== undefined) patch[key] = text(value[key]);
  if (patch.name !== undefined) {
    patch.name = patch.name.trim();
    if (patch.name.length < 2) fail("The store name needs at least 2 letters.");
  }
  if (patch.address !== undefined) {
    patch.address = patch.address.trim();
    if (!patch.address) fail("Enter the address of the store.");
  }
  if (patch.contactPhone !== undefined) {
    patch.contactPhone = patch.contactPhone.trim();
    if (
      patch.contactPhone &&
      (!/^\+?[\d ()-]{6,25}$/.test(patch.contactPhone) ||
        patch.contactPhone.replace(/\D/g, "").length < 6)
    )
      fail("The phone number is not valid.");
  }
  for (const key of ["avatarUrl", "coverImageUrl"] as const)
    if (patch[key] && !isPicture(patch[key]!))
      fail("The photo has no valid address.");
  if (value.latitude !== undefined) {
    patch.latitude = numeric(value.latitude);
    if (Math.abs(patch.latitude) > 90) fail("The latitude is not valid.");
  }
  if (value.longitude !== undefined) {
    patch.longitude = numeric(value.longitude);
    if (Math.abs(patch.longitude) > 180) fail("The longitude is not valid.");
  }
  if ((patch.latitude === undefined) !== (patch.longitude === undefined))
    fail("Both the latitude and the longitude are needed.");
  if (
    patch.schedule !== undefined &&
    parseSchedule(patch.schedule).kind !== "valid"
  )
    fail("The opening hours are not valid.");
  if (!Object.keys(patch).length) fail("There is nothing to save.");
  return patch;
});
export function validateStorePatch(input: unknown): StorePatch {
  const result = storePatchSchema.safeParse(input);
  if (!result.success)
    throw new RestaurantApiError(
      result.error.issues.map((issue) => issue.message).join("\n"),
      400,
    );
  return result.data;
}

/** What somebody sends in to open a store. An administrator looks at it. */
export type StoreApplication = StorePatch & { typeId?: number };

/** As the server takes it: the kind of food goes as a list. */
export function applicationToWire({ typeId, ...patch }: StoreApplication) {
  const { name, address, contactPhone, latitude } = patch;
  if (!name || !address || !contactPhone || latitude === undefined)
    throw new RestaurantApiError("Fill in the name, the phone number and the place of the store.", 400);
  return { ...validateStorePatch(patch), ...(typeId === undefined ? {} : { restaurantTypes: [{ id: typeId }] }) };
}

/** These wait for an administrator, or for their owner: the store itself cannot be used yet. */
export const isUndecided = ({ status }: { status: string }) => status === "PENDING" || status === "REJECTED";
