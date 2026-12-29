import { ADMIN_AREAS, GIVEN_AREAS, type AdminArea, type IUserLogin } from "@repo/types";

/** The names of the pages, as in the menu, and what somebody can do there. */
export const AREAS: Record<AdminArea, { label: string; does: string }> = {
  OVERVIEW: { label: "Overview", does: "Sales, orders and what is going on" },
  STORES: { label: "Stores", does: "Add, edit and lock stores and their owners" },
  DRIVERS: { label: "Drivers", does: "Check documents, edit and lock drivers" },
  CUSTOMERS: { label: "Customers", does: "Edit and lock customer accounts" },
  FINANCE: { label: "Finance", does: "Wallets, transactions and exports" },
  PROMOTIONS: { label: "Promos", does: "Create and stop vouchers" },
  SETTINGS: { label: "Settings", does: "Fees, commissions and limits of the system" },
  ADMINS: { label: "Admins", does: "Create admins and choose their pages" },
};

type Account = Pick<IUserLogin, "role" | "adminAreas"> | null | undefined;

/** People of the other apps have an account as well, with nothing to do here. */
export const isAdminAccount = (user: Account) => /^(ROLE_)?(SUPER_)?ADMIN$/.test(user?.role?.name ?? "");

/** A server that sends no areas is from before there were any: every admin may do everything there. */
export const areasOf = (user: Account): readonly AdminArea[] =>
  isAdminAccount(user) ? (user?.adminAreas ?? GIVEN_AREAS) : [];

export const isMainAdmin = (areas: readonly AdminArea[]) => areas.includes("ADMINS");

/** `Stores, Drivers`, in the order of the menu. */
export const pagesText = (areas: readonly AdminArea[]) =>
  isMainAdmin(areas)
    ? "All pages"
    : ADMIN_AREAS.filter((area) => areas.includes(area))
        .map((area) => AREAS[area].label)
        .join(", ") || "No pages yet";

export const roleText = (areas: readonly AdminArea[]) => (isMainAdmin(areas) ? "Main admin" : "Admin");
