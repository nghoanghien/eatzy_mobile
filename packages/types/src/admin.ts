/** The pages of the admin app. The server decides with every request what an admin may do; the app only hides the rest. */
export const ADMIN_AREAS = [
  "OVERVIEW",
  "STORES",
  "DRIVERS",
  "CUSTOMERS",
  "FINANCE",
  "PROMOTIONS",
  "SETTINGS",
  "ADMINS",
] as const;
export type AdminArea = (typeof ADMIN_AREAS)[number];

/** The admins themselves belong to the main ones only. */
export type GivenArea = Exclude<AdminArea, "ADMINS">;
export const GIVEN_AREAS = ADMIN_AREAS.filter((area): area is GivenArea => area !== "ADMINS");

export interface Admin {
  id: number;
  name: string;
  email: string;
  phoneNumber?: string | null;
  /** Has all the areas, also those that come later. */
  isMain: boolean;
  areas: AdminArea[];
  isActive: boolean;
  createdAt?: string | null;
}

export interface AdminAccess {
  isMain: boolean;
  /** Not read for a main admin. */
  areas: GivenArea[];
}

export interface NewAdmin extends AdminAccess {
  name: string;
  email: string;
  phoneNumber?: string;
  /** To begin with; the person changes it in the app. */
  password: string;
}

/** What is left out stays as it is. */
export type AdminChange = Partial<AdminAccess> & { isActive?: boolean };
