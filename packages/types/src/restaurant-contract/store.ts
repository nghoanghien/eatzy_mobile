import { schema, strict, text, numeric, fail } from "./schema";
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
    if (patch.name.length < 2) fail("Tên quán tối thiểu 2 ký tự.");
  }
  if (patch.address !== undefined) {
    patch.address = patch.address.trim();
    if (!patch.address) fail("Nhập địa chỉ quán.");
  }
  if (patch.contactPhone !== undefined) {
    patch.contactPhone = patch.contactPhone.trim();
    if (
      patch.contactPhone &&
      (!/^\+?[\d ()-]{6,25}$/.test(patch.contactPhone) ||
        patch.contactPhone.replace(/\D/g, "").length < 6)
    )
      fail("Số liên hệ không hợp lệ.");
  }
  for (const key of ["avatarUrl", "coverImageUrl"] as const)
    if (patch[key] && !/^https?:\/\/\S+$/.test(patch[key]!))
      fail("Ảnh cần URL http/https.");
  if (value.latitude !== undefined) {
    patch.latitude = numeric(value.latitude);
    if (Math.abs(patch.latitude) > 90) fail("Vĩ độ không hợp lệ.");
  }
  if (value.longitude !== undefined) {
    patch.longitude = numeric(value.longitude);
    if (Math.abs(patch.longitude) > 180) fail("Kinh độ không hợp lệ.");
  }
  if ((patch.latitude === undefined) !== (patch.longitude === undefined))
    fail("Cần nhập cả vĩ độ và kinh độ.");
  if (
    patch.schedule !== undefined &&
    parseSchedule(patch.schedule).kind !== "valid"
  )
    fail("Lịch hoạt động không hợp lệ.");
  if (!Object.keys(patch).length) fail("Chưa có thay đổi để lưu.");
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
