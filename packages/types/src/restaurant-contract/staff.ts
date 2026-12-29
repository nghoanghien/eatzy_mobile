import { EMAIL, PASSWORD_LEAST } from "../account";
import type { Decoder } from "./contracts";
import { bool, fail, instant, integer, list, record, schema, strict, text } from "./schema";

/** What somebody can do at a store. The server decides it with every request; the app only hides what is not there. */
export const STORE_RIGHTS = [
  "VIEW_ORDERS",
  "HANDLE_ORDERS",
  "MARK_READY",
  "SET_AVAILABILITY",
  "EDIT_MENU",
  "MANAGE_STOCK",
  "MANAGE_SHIFTS",
  "MANAGE_STORE",
  "VIEW_INSIGHTS",
  "USE_WALLET",
  "MANAGE_STAFF",
] as const;
export type StoreRight = (typeof STORE_RIGHTS)[number];

export const STAFF_ROLES = ["MANAGER", "CASHIER", "KITCHEN"] as const;
export type StaffRole = (typeof STAFF_ROLES)[number];
export type StoreRole = "OWNER" | StaffRole;

export interface StoreAccess {
  restaurantId: number;
  role: StoreRole;
  rights: StoreRight[];
}

export interface StaffMember {
  id: number;
  userId: number;
  /** Empty when the account cannot be read right now. */
  name: string;
  email: string;
  phoneNumber: string;
  role: StaffRole;
  isActive: boolean;
  createdAt: string;
}

export interface NewStaff {
  name: string;
  email: string;
  phoneNumber?: string;
  /** To begin with; the person changes it in the app. */
  password: string;
  role: StaffRole;
}
export type StaffChange = { role?: StaffRole; isActive?: boolean };

const staffRole = (value: unknown): StaffRole => {
  const role = STAFF_ROLES.find((one) => one === value);
  if (!role) fail("Choose what this person does.");
  return role;
};
const words = (value: unknown) => (value === null || value === undefined ? "" : text(value));

export const decodeStoreAccess: Decoder<StoreAccess> = (value) => {
  const row = record(value);
  return {
    restaurantId: integer(row.restaurantId, 1),
    role: row.role === "OWNER" ? "OWNER" : staffRole(row.role),
    // A right that this version does not know belongs to a page it does not have
    rights: list(row.rights).filter((right): right is StoreRight => STORE_RIGHTS.includes(right as StoreRight)),
  };
};

export const decodeStaffMember: Decoder<StaffMember> = (value) => {
  const row = record(value);
  return {
    id: integer(row.id, 1),
    userId: integer(row.userId, 1),
    name: words(row.name),
    email: words(row.email),
    phoneNumber: words(row.phoneNumber),
    role: staffRole(row.role),
    isActive: bool(row.isActive),
    createdAt: instant(row.createdAt),
  };
};
export const decodeStaff: Decoder<StaffMember[]> = (value) => list(value).map(decodeStaffMember);

export { EMAIL, PASSWORD_LEAST };

export const newStaffSchema = schema<NewStaff>((input) => {
  const row = strict(input, ["name", "email", "phoneNumber", "password", "role"]);
  const name = text(row.name).trim();
  if (!name) fail("Enter a name.");
  const email = text(row.email).trim();
  if (!EMAIL.test(email)) fail("Enter a valid email address.");
  const password = text(row.password);
  if (password.length < PASSWORD_LEAST) fail(`The password has at least ${PASSWORD_LEAST} characters.`);
  const phoneNumber = words(row.phoneNumber).trim();
  return { name, email, password, role: staffRole(row.role), ...(phoneNumber ? { phoneNumber } : {}) };
});

export const staffChangeSchema = schema<StaffChange>((input) => {
  const row = strict(input, ["role", "isActive"]);
  const change: StaffChange = {
    ...(row.role === undefined ? {} : { role: staffRole(row.role) }),
    ...(row.isActive === undefined ? {} : { isActive: bool(row.isActive) }),
  };
  if (Object.keys(change).length === 0) fail("Nothing was changed.");
  return change;
});
