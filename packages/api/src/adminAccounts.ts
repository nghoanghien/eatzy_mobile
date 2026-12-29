import { MOCK_AUTH_USERS, plain, SAMPLE_PASSWORD, type AdminAccount, type AdminSeed } from "@repo/mock";
import { ADMIN_AREAS, GIVEN_AREAS, type AdminArea, type IUserLogin } from "@repo/types";
import { answer, find, nextId, refuse, type Data } from "./mockTools";

/** Who may do what in the sample data, as on the server. The first one that fits counts; nothing else is guarded. */
const NEEDS: readonly (readonly [route: RegExp, areas: readonly AdminArea[], methods?: readonly string[]])[] = [
  [/^\/users\/admins(\/|$)/, ["ADMINS"]],
  [/^\/orders\/dashboard$/, ["OVERVIEW"]],
  [/^\/orders(\/|$)/, ["OVERVIEW", "STORES", "DRIVERS", "CUSTOMERS", "FINANCE"]],
  [/^\/customer-profiles(\/|$)/, ["CUSTOMERS"]],
  [/^\/driver-(profiles|kyc-revisions)(\/|$)/, ["DRIVERS"]],
  [/^\/restaurants(\/|$)/, ["STORES"], ["POST", "PUT", "DELETE"]],
  [/^\/wallets(\/|$)/, ["FINANCE", "STORES"]],
  [/^\/wallet-transactions(\/|$)/, ["FINANCE"]],
  [/^\/vouchers(\/|$)/, ["PROMOTIONS"]],
  [/^\/system-configurations(\/|$)/, ["SETTINGS"]],
];

const areasOf = ({ isMain, areas }: Pick<AdminAccount, "isMain" | "areas">): AdminArea[] =>
  isMain ? [...ADMIN_AREAS] : GIVEN_AREAS.filter((area) => areas.includes(area));

/** The accounts of the admins in the sample data. `readActor` tells who is signed in. */
export function createAdminAccounts(db: AdminSeed, readActor: () => number | undefined) {
  const actor = () => db.admins.find(({ id }) => id === readActor()) ?? db.admins[0]!;

  const view = ({ password: _, ...admin }: AdminAccount) => ({ ...admin, areas: areasOf(admin) });
  const user = (admin: AdminAccount): IUserLogin => ({
    ...MOCK_AUTH_USERS.superAdmin!,
    id: admin.id,
    name: admin.name,
    email: admin.email,
    phone: admin.phoneNumber ?? undefined,
    adminAreas: areasOf(admin),
  });
  const chosen = ({ isMain, areas = [] }: Data) => {
    const given = GIVEN_AREAS.filter((area) => areas.includes(area));
    if (!isMain && given.length === 0) refuse(400, "Choose at least one page for this admin");
    return { isMain: !!isMain, areas: given };
  };

  const login = ({ username, password }: Data) => {
    const isTheirs = ({ email }: { email: string }) => email === String(username).trim().toLowerCase();
    const admin = db.admins.find(isTheirs);
    // People of the other apps have an account as well, but nothing to do here
    const other = [...Object.values(MOCK_AUTH_USERS), ...db.users].find(isTheirs);
    if ((!admin && !other) || password !== (admin?.password ?? SAMPLE_PASSWORD))
      return refuse(401, "The email or the password is wrong.");
    if (admin && !admin.isActive) refuse(401, "This account is locked. Please contact support.");
    return answer({ access_token: "sample_session", user: admin ? user(admin) : other });
  };

  const add = (data: Data) => {
    const email = String(data.email).trim().toLowerCase();
    if ([...db.admins, ...db.users].some((row) => row.email === email)) refuse(400, "This email is already in use");
    const admin: AdminAccount = {
      id: nextId([...db.admins, ...db.users]),
      name: String(data.name).trim(),
      email,
      phoneNumber: data.phoneNumber ?? null,
      password: String(data.password),
      ...chosen(data),
      isActive: true,
      createdAt: new Date().toISOString(),
    };
    db.admins.push(admin);
    return answer(view(admin));
  };

  const change = (id: string, data: Data) => {
    const admin = find(db.admins, id);
    if (admin === actor()) refuse(400, "You cannot change your own access. Ask another main admin");
    if (data.isMain !== undefined || data.areas !== undefined) Object.assign(admin, chosen({ ...admin, ...data }));
    if (data.isActive !== undefined) admin.isActive = data.isActive;
    return answer(view(admin));
  };

  /** `undefined` when it is about something else. */
  return (route: string, method: string, data: Data): unknown => {
    if (route === "/auth/login") return login(data);
    if (route === "/auth/account") return answer({ user: user(actor()) });
    const [, areas] =
      NEEDS.find(([path, , methods]) => path.test(route) && (!methods || methods.includes(method))) ?? [];
    if (areas && !areasOf(actor()).some((area) => areas.includes(area))) refuse(403, "Access Denied");
    if (route === "/users/admins")
      return method === "GET"
        ? answer([...db.admins].sort((a, b) => plain(a.name).localeCompare(plain(b.name))).map(view))
        : add(data);
    const one = /^\/users\/admins\/(\d+)$/.exec(route)?.[1];
    return one ? change(one, data) : undefined;
  };
}
