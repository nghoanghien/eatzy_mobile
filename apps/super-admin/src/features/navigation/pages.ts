import type { AdminArea } from "@repo/types";

/** In the order of the menu on the web, with the admins in place of its Roles page. */
export const PAGES = [
  { id: "dashboard", area: "OVERVIEW" },
  { id: "restaurants", area: "STORES" },
  { id: "drivers", area: "DRIVERS" },
  { id: "customers", area: "CUSTOMERS" },
  { id: "finance", area: "FINANCE" },
  { id: "promotions", area: "PROMOTIONS" },
  { id: "system-config", area: "SETTINGS" },
  { id: "admins", area: "ADMINS" },
  { id: "profile", area: null },
] as const satisfies readonly { id: string; area: AdminArea | null }[];

export type PageId = (typeof PAGES)[number]["id"];

/** The pages of an admin. Everybody has their profile. */
export const pagesOf = (areas: readonly AdminArea[]): PageId[] =>
  PAGES.filter(({ area }) => area === null || areas.includes(area)).map(({ id }) => id);

/** Where the app opens, and where Back leads to. */
export const firstPage = (areas: readonly AdminArea[]): PageId => pagesOf(areas)[0]!;
