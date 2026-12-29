import { adminApi } from "@repo/api";
import { GIVEN_AREAS, type Admin, type AdminAccess, type GivenArea } from "@repo/types";
import type { ListParams } from "@/hooks/useAdminList";
import { pagesText, roleText } from "@/features/auth/access";

export const ACCESS_KINDS = [
  { isMain: true, label: "Main admin", does: "All pages, and manages the other admins" },
  { isMain: false, label: "Some pages", does: "Only the pages you choose below" },
] as const;

const plain = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/gi, "d")
    .toLowerCase();

/** `filter` holds what is chosen in the filters: `main`, `some`, `active`, `locked`. */
export function pickAdmins(
  admins: readonly Admin[],
  { search = "", filter = "" }: Pick<ListParams, "search" | "filter">,
) {
  const wanted = plain(search.trim());
  const chosen = filter.split(",");
  return admins.filter(
    ({ name, email, phoneNumber, isMain, isActive }) =>
      [name, email, phoneNumber ?? ""].some((text) => plain(text).includes(wanted)) &&
      !chosen.includes(isMain ? "some" : "main") &&
      !chosen.includes(isActive ? "locked" : "active"),
  );
}

/** There are only a few of them, so the server sends all at once. */
export async function loadAdmins(params: ListParams) {
  const answer = await adminApi.list();
  const result = pickAdmins(answer.data ?? [], params);
  return { ...answer, data: { meta: { page: 1, pageSize: result.length, pages: 1, total: result.length }, result } };
}

export const accessOf = ({ isMain, areas }: Admin): AdminAccess => ({
  isMain,
  areas: GIVEN_AREAS.filter((area) => areas.includes(area)),
});

export const isSameAccess = (one: AdminAccess, other: AdminAccess) =>
  one.isMain === other.isMain && (one.isMain || one.areas.join() === other.areas.join());

/** In the order of the menu, whatever was tapped first. */
export const toggleArea = (areas: readonly GivenArea[], area: GivenArea) =>
  GIVEN_AREAS.filter((one) => (one === area) !== areas.includes(one));

export const accessText = ({ isMain, areas }: Admin) => ({
  role: isMain ? "Main admin" : roleText(areas),
  pages: isMain ? "All pages" : pagesText(areas),
});
