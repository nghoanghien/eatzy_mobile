import type { HttpRequest, Method } from "@repo/types/restaurant-contract/contracts";
import { RestaurantApiError } from "@repo/types/restaurant-contract/errors";
import {
  newStaffSchema,
  staffChangeSchema,
  STORE_RIGHTS,
  type StaffMember,
  type StoreAccess,
  type StoreRight,
  type StoreRole,
} from "@repo/types/restaurant-contract/staff";
import type { MockAccount } from "./fixtures";

/** As `StoreRole` on the server. */
export const RIGHTS: Record<StoreRole, readonly StoreRight[]> = {
  OWNER: STORE_RIGHTS,
  MANAGER: STORE_RIGHTS.filter((right) => right !== "USE_WALLET" && right !== "MANAGE_STAFF"),
  CASHIER: ["VIEW_ORDERS", "HANDLE_ORDERS", "MARK_READY", "SET_AVAILABILITY"],
  KITCHEN: ["VIEW_ORDERS", "MARK_READY", "SET_AVAILABILITY", "MANAGE_STOCK"],
};

const MY = "\\/api\\/v1\\/restaurants\\/my";
/** What a request needs, the first that fits. Whatever is not in here is open to everybody at the store. */
const NEEDED: readonly (readonly [route: RegExp, right: StoreRight, methods?: readonly Method[]])[] = [
  [/^\/api\/v1\/wallet/, "USE_WALLET"],
  [/^\/api\/v1\/(restaurants\/reports|reviews|ai\/advisor)(\/|$)/, "VIEW_INSIGHTS"],
  [/^\/api\/v1\/dishes\/\d+\/availability$/, "SET_AVAILABILITY"],
  [/^\/api\/v1\/dish(es|-categories)(\/|$)/, "EDIT_MENU", ["POST", "PUT", "DELETE"]],
  [new RegExp(`^${MY}\\/(inventory|dish-ops)(\\/|$)`), "MANAGE_STOCK"],
  [new RegExp(`^${MY}\\/(shifts|opening-hours|closures)(\\/|$)`), "MANAGE_SHIFTS"],
  [new RegExp(`^${MY}\\/staff(\\/|$)`), "MANAGE_STAFF"],
  [/^\/api\/v1\/restaurants\/my-restaurant$/, "MANAGE_STORE", ["PUT"]],
  [/^\/api\/v1\/restaurants\/(open|close)$/, "MANAGE_STORE"],
  [/^\/api\/v1\/orders\/\d+\/restaurant\/(accept|reject)$/, "HANDLE_ORDERS"],
  [/^\/api\/v1\/orders\/\d+\/restaurant\/ready$/, "MARK_READY"],
];

export const roleOf = (account: MockAccount): StoreRole => account.staff?.role ?? "OWNER";

export function requireRight(account: MockAccount, method: Method, path: string) {
  const needed = NEEDED.find(([route, , methods]) => route.test(path) && (!methods || methods.includes(method)))?.[1];
  if (needed && !RIGHTS[roleOf(account)].includes(needed))
    throw new RestaurantApiError("Your role at this store does not allow this.", 403);
}

const viewOf = ({ user, staff }: MockAccount): StaffMember => ({
  id: staff!.id,
  userId: user.id,
  name: user.name,
  email: user.email,
  phoneNumber: user.phone ?? "",
  role: staff!.role,
  isActive: staff!.isActive,
  createdAt: staff!.createdAt,
});

/** The staff of the store of `account`. `onLock`: signs somebody out at once. */
export function handleStaff(
  accounts: MockAccount[],
  account: MockAccount,
  request: HttpRequest,
  path: string,
  now: () => number,
  onLock: (userId: number) => void,
): { status: number; data: unknown } | undefined {
  if (path === "/api/v1/restaurants/my/access" && request.method === "GET") {
    const role = roleOf(account);
    const access: StoreAccess = { restaurantId: account.restaurantId!, role, rights: [...RIGHTS[role]] };
    return { status: 200, data: access };
  }
  const id = /^\/api\/v1\/restaurants\/my\/staff(?:\/([1-9]\d*))?$/.exec(path);
  if (!id) return undefined;
  const team = accounts.filter((one) => one.staff && one.restaurantId === account.restaurantId);
  if (!id[1] && request.method === "GET") return { status: 200, data: team.map(viewOf) };
  if (!id[1] && request.method === "POST") {
    const wanted = newStaffSchema.parse(request.body);
    if (accounts.some(({ user }) => user.email.toLowerCase() === wanted.email.toLowerCase()))
      throw new RestaurantApiError(`Email already exists: ${wanted.email}`, 400);
    const added: MockAccount = {
      user: {
        id: Math.max(...accounts.map(({ user }) => user.id)) + 1,
        name: wanted.name,
        email: wanted.email,
        phone: wanted.phoneNumber,
        role: { ...account.user.role },
      },
      password: wanted.password,
      restaurantId: account.restaurantId,
      staff: {
        id: Math.max(0, ...accounts.map(({ staff }) => staff?.id ?? 0)) + 1,
        role: wanted.role,
        isActive: true,
        createdAt: new Date(now()).toISOString(),
      },
    };
    accounts.push(added);
    return { status: 201, data: viewOf(added) };
  }
  if (id[1] && request.method === "PUT") {
    const member = team.find(({ staff }) => staff!.id === Number(id[1]));
    if (!member) throw new RestaurantApiError("This staff account was not found", 400);
    Object.assign(member.staff!, staffChangeSchema.parse(request.body));
    if (!member.staff!.isActive) onLock(member.user.id);
    return { status: 200, data: viewOf(member) };
  }
  return undefined;
}
