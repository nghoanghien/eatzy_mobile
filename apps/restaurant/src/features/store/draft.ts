import type { RestaurantDto } from "../../services/restaurant-api/contracts";
import {
  validateStorePatch,
  type StorePatch,
} from "../../services/restaurant-api/store";
import {
  closedWeek,
  parseSchedule,
  serializeSchedule,
  type OpeningDay,
} from "./schedule";
export type StoreDraft = {
  name: string;
  description: string;
  address: string;
  contactPhone: string;
  avatarUrl: string;
  coverImageUrl: string;
  latitude: string;
  longitude: string;
  days?: OpeningDay[];
};
const fields = [
  "name",
  "description",
  "address",
  "contactPhone",
  "avatarUrl",
  "coverImageUrl",
] as const;
export function draftFromStore(store: RestaurantDto): StoreDraft {
  const schedule = parseSchedule(store.schedule);
  return {
    name: store.name,
    description: store.description ?? "",
    address: store.address,
    contactPhone: store.contactPhone ?? "",
    avatarUrl: store.avatarUrl ?? "",
    coverImageUrl: store.coverImageUrl ?? "",
    latitude:
      store.latitude === undefined || store.latitude === null
        ? ""
        : String(store.latitude),
    longitude:
      store.longitude === undefined || store.longitude === null
        ? ""
        : String(store.longitude),
    days: schedule.kind === "valid" ? schedule.days : undefined,
  };
}
export function storeDraftDirty(
  base: RestaurantDto,
  draft: StoreDraft,
): boolean {
  return JSON.stringify(draftFromStore(base)) !== JSON.stringify(draft);
}
export function storeDraftPatch(
  base: RestaurantDto,
  draft: StoreDraft,
): StorePatch {
  const initial = draftFromStore(base),
    patch: StorePatch = {};
  for (const field of fields)
    if (draft[field] !== initial[field]) patch[field] = draft[field];
  if (
    draft.latitude !== initial.latitude ||
    draft.longitude !== initial.longitude
  ) {
    if (!draft.latitude.trim() || !draft.longitude.trim())
      throw Error("Nhập cả vĩ độ và kinh độ; chưa hỗ trợ xóa tọa độ đã lưu.");
    const coordinate = (value: string) =>
      /^-?\d+(?:\.\d+)?$/.test(value.trim()) ? Number(value) : NaN;
    patch.latitude = coordinate(draft.latitude);
    patch.longitude = coordinate(draft.longitude);
  }
  if (JSON.stringify(initial.days) !== JSON.stringify(draft.days)) {
    if (!draft.days)
      throw Error("Cần thiết lập lịch hợp lệ trước khi thay lịch đã lưu.");
    patch.schedule = serializeSchedule(draft.days);
  }
  return validateStorePatch(patch);
}
export const newStoreWeek = () => closedWeek();
