import { createAdminSeed, plain, type AdminSeed, type AdminUser } from "@repo/mock";
import type { DriverKycRevision, DriverProfile, Restaurant, Voucher } from "@repo/types";
import { createAdminAccounts } from "./adminAccounts";
import type { AdminDashboard } from "./order/order.api";
import { driverKycFields } from "./driver-kyc";
import {
  answer,
  documentsOf,
  find,
  nextId,
  pageOf,
  queryOf,
  refuse,
  sent,
  type Data,
  type Params,
  type Row,
} from "./mockTools";

/**
 * The backend as the super admin sees it, for the mock mode: what is changed in the app stays changed until it is
 * closed. The other roles keep the fixed answers of `mockAdapter`.
 */
const DAY = 86_400_000;
const ZONE = "Asia/Ho_Chi_Minh";
const ACTIVE_ORDER = new Set(["PENDING", "PREPARING", "DRIVER_ASSIGNED", "READY", "PICKED_UP", "ARRIVED"]);
const DOCUMENTS: readonly string[] = driverKycFields;

function remove<T extends Row>(rows: T[], id: unknown) {
  rows.splice(rows.indexOf(find(rows, id)), 1);
  return answer(null, "Deleted");
}

/** The day in Vietnam, which is seven hours ahead all year. (`toLocaleDateString` takes a second for a month of orders.) */
const dayOf = (time: string | number) => new Date(new Date(time).getTime() + 7 * 3_600_000).toISOString().slice(0, 10);

function growth(now: number, before: number) {
  return before === 0 ? null : Math.round(((now - before) / before) * 1000) / 10;
}

export function adminDashboard(db: AdminSeed, now = Date.now()): AdminDashboard {
  const settled = db.orders.filter((order) => order.orderStatus === "DELIVERED");
  const today = dayOf(now);
  const yesterday = dayOf(now - DAY);
  // Once for each order: asked again for every day of the charts, it took a second of every five on a phone
  const dayOfOrder = new Map(db.orders.map((order) => [order, dayOf(order.createdAt)]));
  const on = (day: string) => db.orders.filter((order) => dayOfOrder.get(order) === day);
  const revenueOf = (orders: typeof db.orders) => orders.reduce((sum, order) => sum + order.totalAmount, 0);
  const settledOn = (day: string) => revenueOf(settled.filter((order) => dayOfOrder.get(order) === day));
  const days = (count: number, value: (day: string) => number) =>
    Array.from({ length: count }, (_, i) => {
      const date = dayOf(now - (count - 1 - i) * DAY);
      return { date, label: `${date.slice(8)}/${date.slice(5, 7)}`, value: value(date) };
    });
  const totalRevenue = revenueOf(settled);

  const byStore = new Map<number, number>();
  for (const order of settled) {
    byStore.set(order.restaurant.id, (byStore.get(order.restaurant.id) ?? 0) + order.totalAmount);
  }
  const topRestaurants = [...byStore]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([id, revenue]) => {
      const store = db.restaurants.find((row) => row.id === id);
      return {
        id: String(id),
        name: store?.name ?? `#${id}`,
        revenue,
        type: [store?.restaurantTypes ?? []].flat()[0]?.name ?? "",
        image: store?.avatarUrl ?? "",
      };
    });

  return {
    timezone: ZONE,
    generatedAt: new Date(now).toISOString(),
    stats: {
      totalRevenue,
      todayRevenue: settledOn(today),
      revenueGrowth: growth(settledOn(today), settledOn(yesterday)),
      totalOrders: db.orders.length,
      todayOrders: on(today).length,
      orderGrowth: growth(on(today).length, on(yesterday).length),
      activeOrders: db.orders.filter((order) => ACTIVE_ORDER.has(order.orderStatus)).length,
      completedOrders: settled.length,
      totalCustomers: new Set(db.orders.map((order) => order.customer.id)).size,
      totalRestaurants: byStore.size,
      activeDrivers: new Set(db.orders.flatMap((order) => (order.driver ? [order.driver.id] : []))).size,
      userGrowth: null,
      averageOrderValue: settled.length ? Math.round(totalRevenue / settled.length) : 0,
    },
    revenueChartData: days(30, settledOn),
    orderTrendData: days(7, (day) => on(day).length),
    topRestaurants,
    recentActivities: db.orders.slice(0, 10).map((order) => ({
      id: String(order.id),
      type: "order",
      description: `Order #${order.id} at ${order.restaurant.name}`,
      timestamp: order.createdAt,
      status: order.orderStatus,
    })),
  };
}

export function createAdminMock(
  db: AdminSeed = createAdminSeed(),
  readActor: () => number | undefined = () => undefined,
) {
  const accounts = createAdminAccounts(db, readActor);
  for (const revision of db.revisions) {
    const driver = db.drivers.find(({ id }) => id === revision.driverProfileId);
    if (driver) revision.documents = { ...documentsOf(driver), ...revision.documents };
  }
  // The server knows only the id of an owner
  for (const store of db.restaurants) store.ownerId = store.owner?.id;

  /** An account is shown inside the profile, the store and the ledger as well. */
  const spreadUser = (user: AdminUser) => {
    const { id, name, isActive } = user;
    for (const driver of db.drivers) if (driver.user.id === id) Object.assign(driver.user, { name, isActive });
    for (const customer of db.customers) if (customer.user.id === id) Object.assign(customer.user, { name, isActive });
    for (const store of db.restaurants) if (store.owner?.id === id) store.owner = { id, name, isActive };
  };

  const saveDriver = (data: Data) => {
    const driver = find(db.drivers, data.id) as DriverProfile & Data;
    const changed = Object.entries(sent(data)).filter(([key, value]) => key !== "id" && driver[key] !== value);
    const state = driver.kycRevisionState!;
    const documents = changed.filter(([key]) => DOCUMENTS.includes(key));
    // Documents that were approved before are not replaced until the new ones have been reviewed
    const mustWait = driver.kycEligible === true && documents.length > 0;
    for (const [key, value] of changed) if (!mustWait || !DOCUMENTS.includes(key)) driver[key] = value;
    if (mustWait) {
      const pending: DriverKycRevision = {
        id: nextId(db.revisions),
        driverProfileId: driver.id,
        revisionNumber: state.activeRevisionNumber + 1,
        baseRevisionId: null,
        lockVersion: (state.pendingRevision?.lockVersion ?? 0) + 1,
        status: "PENDING",
        documents: { ...(state.pendingRevision?.documents ?? documentsOf(driver)), ...Object.fromEntries(documents) },
        submittedBy: 4,
        submittedAt: new Date().toISOString(),
        reviewedBy: null,
        reviewedAt: null,
        reason: null,
        reviewSource: "ADMIN",
      };
      db.revisions = db.revisions.filter((row) => row.driverProfileId !== driver.id || row.status !== "PENDING");
      db.revisions.push(pending);
      state.pendingRevision = pending;
    }
    return answer(driver);
  };

  const review = (driverId: string, revisionId: string, data: Data) => {
    const driver = find(db.drivers, driverId) as DriverProfile & Data;
    const revision = find(db.revisions, revisionId);
    if (revision.status !== "PENDING" || revision.lockVersion !== data.expectedVersion) {
      refuse(409, "Someone else just handled these papers, or the driver just sent new ones.");
    }
    if (data.decision === "REJECT" && !String(data.reason ?? "").trim())
      refuse(400, "A reason for the rejection is required.");
    revision.status = data.decision === "APPROVE" ? "APPROVED" : "REJECTED";
    revision.reviewedBy = 4;
    revision.reviewedAt = new Date().toISOString();
    revision.reason = data.reason ?? null;
    const state = driver.kycRevisionState!;
    state.pendingRevision = null;
    if (revision.status === "APPROVED") {
      Object.assign(driver, revision.documents);
      state.activeRevisionNumber = revision.revisionNumber;
    }
    return answer(driver);
  };

  function serve(url: string, method: string, data: Data, params: Params): unknown {
    const [path = ""] = url.split("?");
    const route = path.replace(/^.*\/api\/v1/, "");
    const at = (pattern: RegExp) => pattern.exec(route)?.slice(1) as string[] | undefined;
    const isGet = method === "GET";
    let match: string[] | undefined;

    // ---- Who is asking, and the other admins
    const own = accounts(route, method, data);
    if (own !== undefined) return own;

    // ---- Dashboard and orders
    if (route === "/orders/dashboard") return answer(adminDashboard(db));
    if (isGet && (match = at(/^\/orders\/(\d+)$/))) return answer(find(db.orders, match[0]));
    if (isGet && route === "/orders") return pageOf(db.orders, params);

    // ---- Accounts
    if ((match = at(/^\/users\/(\d+)\/active$/))) {
      const user = find(db.users, match[0]);
      user.isActive = String(params.isActive) === "true";
      spreadUser(user);
      return answer(user);
    }
    if (isGet && (match = at(/^\/users\/(\d+)$/))) return answer(find(db.users, match[0]));
    if (route === "/users") {
      if (isGet) return pageOf(db.users, params);
      const user = Object.assign(find(db.users, data.id), sent(data));
      spreadUser(user);
      return answer(user);
    }

    // ---- Customers
    if ((match = at(/^\/customer-profiles\/(\d+)$/))) {
      return isGet ? answer(find(db.customers, match[0])) : remove(db.customers, match[0]);
    }
    if (route === "/customer-profiles") {
      if (isGet) return pageOf(db.customers, params);
      const { id, dateOfBirth, date_of_birth = dateOfBirth, hometown } = data;
      const customer = Object.assign(find(db.customers, id), sent({ date_of_birth, hometown }));
      customer.updatedAt = new Date().toISOString();
      return answer(customer);
    }

    // ---- Drivers
    if (route === "/driver-kyc-revisions/pending") {
      const pending = db.revisions.filter((row) => row.status === "PENDING");
      return pageOf(pending, { ...params, sort: "submittedAt,asc" });
    }
    if ((match = at(/^\/driver-profiles\/(\d+)\/kyc-revisions\/(\d+)\/review$/))) {
      return review(match[0]!, match[1]!, data);
    }
    if ((match = at(/^\/driver-profiles\/(\d+)\/kyc-revisions$/))) {
      const own = db.revisions.filter((row) => row.driverProfileId === Number(match![0]));
      return pageOf(own, { ...params, sort: "revisionNumber,desc" });
    }
    if ((match = at(/^\/driver-profiles\/(\d+)$/))) {
      if (!isGet) {
        db.revisions = db.revisions.filter((row) => row.driverProfileId !== Number(match![0]));
        return remove(db.drivers, match[0]);
      }
      return answer(find(db.drivers, match[0]));
    }
    if (route === "/driver-profiles") {
      if (isGet) return pageOf(db.drivers, params);
      if (method === "PUT") return saveDriver(data);
      const userId = Number(data.user?.id);
      const user = find(db.users, userId);
      if (db.drivers.some((row) => row.user.id === userId)) refuse(409, "This account already has a driver profile.");
      const driver = {
        ...sent(data),
        id: nextId(db.drivers),
        user: { ...user },
        status: data.status ?? "OFFLINE",
        kycEligible: false,
        kycRevisionState: { activeRevisionNumber: 0, legacyApproved: false, pendingRevision: null },
        completedTrips: 0,
        createdAt: new Date().toISOString(),
      } as (typeof db.drivers)[number];
      db.drivers.unshift(driver);
      return answer(driver);
    }

    // ---- Stores
    if ((match = at(/^\/restaurants\/(\d+)$/))) {
      return isGet ? answer(find(db.restaurants, match[0])) : remove(db.restaurants, match[0]);
    }
    if (route === "/restaurants") {
      // Only the ids are taken from what was sent
      if (data.restaurantTypes) {
        const ids = (data.restaurantTypes as Row[]).map(({ id }) => id);
        data = {
          ...data,
          restaurantTypes: ids.map((id) => find(db.foodTypes, id)).map(({ id, name }) => ({ id, name })),
        };
      }
      if (isGet)
        return pageOf(
          db.restaurants.map(({ owner: _, ...store }) => store),
          params,
        );
      if (method === "PUT") return answer(Object.assign(find(db.restaurants, data.id), sent(data)));
      const owner = db.users.find((row) => row.id === data.ownerId);
      if (!owner) return refuse(400, "Owner is required");
      if (db.restaurants.some((row) => row.ownerId === owner.id)) refuse(400, "Owner already has a restaurant");
      const store = {
        ...(sent(data) as Partial<Restaurant>),
        owner: { id: owner.id, name: owner.name, isActive: owner.isActive },
        id: nextId(db.restaurants),
        slug: plain(data.name).replace(/[^a-z0-9]+/g, "-"),
        createdAt: new Date().toISOString(),
      } as (typeof db.restaurants)[number];
      db.restaurants.unshift(store);
      return answer(store);
    }

    // ---- Types of food
    if ((match = at(/^\/restaurant-types\/(\d+)$/))) {
      if (isGet) return answer(find(db.foodTypes, match[0]));
      const id = Number(match[0]);
      for (const store of db.restaurants as Data[])
        store.restaurantTypes = [store.restaurantTypes ?? []].flat().filter((type: Row) => type.id !== id);
      return remove(db.foodTypes, id);
    }
    if (route === "/restaurant-types") {
      if (isGet) return pageOf(db.foodTypes, params);
      const isUsed = db.foodTypes.some(({ id, slug }) => slug === data.slug && id !== data.id);
      if (isUsed) refuse(400, `Restaurant type already exists with slug: ${data.slug}`);
      if (method === "PUT") {
        const type = Object.assign(find(db.foodTypes, data.id), sent(data));
        for (const store of db.restaurants as Data[])
          for (const own of [store.restaurantTypes ?? []].flat()) if (own.id === type.id) own.name = type.name;
        return answer(type);
      }
      if (!data.slug) refuse(400, "Slug must contain 1 to 255 characters");
      const type = { displayOrder: 0, ...sent(data), id: nextId(db.foodTypes) } as (typeof db.foodTypes)[number];
      db.foodTypes.push(type);
      return answer(type);
    }

    // ---- Bank transfers
    if (route === "/payment/sepay/transfers") {
      const { status, page = 1, size = 20 } = params as Params & { status?: string };
      const found = db.transfers.filter((row) => !status || row.status === status);
      const [at, most] = [Number(page), Number(size)];
      return answer({ items: found.slice((at - 1) * most, at * most), total: found.length, page: at, size: most });
    }
    if ((match = at(/^\/payment\/sepay\/transfers\/(\d+)\/resolve$/))) {
      const row = find(db.transfers, match[0]);
      if (!["NEEDS_REVIEW", "UNMATCHED"].includes(row.status)) refuse(409, "Transfer is already settled");
      if (data.toWallet && row.orderId === null && row.topUpId === null) refuse(400, "Transfer belongs to no customer");
      const resolvedAt = new Date().toISOString();
      return answer(Object.assign(row, { status: "RESOLVED", resolvedAt, note: data.note?.trim() || row.note }));
    }

    // ---- Wallets
    if ((match = at(/^\/wallets\/user\/(\d+)$/))) {
      const userId = Number(match[0]);
      const last = db.transactions.filter((row) => row.wallet.user.id === userId).pop();
      const user = db.users.find((row) => row.id === userId);
      if (!user) return answer(null);
      return answer({ id: userId + 5_000, balance: last?.balanceAfter ?? 0, user });
    }
    if (route === "/wallet-transactions") {
      const wanted = plain(params.search?.trim());
      const rows = wanted
        ? db.transactions.filter((row) =>
            [row.id, `TX-${String(row.id).padStart(6, "0")}`, row.description, row.wallet.user.name].some((text) =>
              plain(text).includes(wanted),
            ),
          )
        : db.transactions;
      return pageOf(rows, params);
    }

    // ---- Vouchers
    if ((match = at(/^\/vouchers\/(\d+)$/))) {
      const voucher = find(db.vouchers, match[0]);
      // The history of a voucher stays: deleting only takes it out of use
      if (method === "DELETE") voucher.active = false;
      return answer(voucher);
    }
    if (route === "/vouchers") {
      if (isGet) return pageOf(db.vouchers, params);
      const { restaurantIds, totalQuantity, ...rest } = sent(data) as Data;
      const isSameCode = (row: Voucher) => row.code === rest.code && row.id !== rest.id;
      if (rest.code && db.vouchers.some(isSameCode)) refuse(400, `The code ${rest.code} already exists.`);
      const scope = restaurantIds && {
        applyToAll: restaurantIds.length === 0,
        restaurants: db.restaurants.filter((row) => restaurantIds.includes(row.id)) as Restaurant[],
      };
      if (method === "PUT") {
        const voucher = Object.assign(find(db.vouchers, rest.id), rest, scope);
        // Sent as the difference
        voucher.totalQuantity += totalQuantity ?? 0;
        voucher.remainingQuantity += totalQuantity ?? 0;
        return answer(voucher);
      }
      const voucher = {
        applyToAll: true,
        restaurants: [],
        ...rest,
        ...scope,
        id: nextId(db.vouchers),
        active: rest.active ?? true,
        totalQuantity: totalQuantity ?? 0,
        remainingQuantity: totalQuantity ?? 0,
        createdAt: new Date().toISOString(),
      } as unknown as Voucher;
      db.vouchers.unshift(voucher);
      return answer(voucher);
    }

    // ---- System configuration
    if (route === "/system-configurations") {
      if (isGet) return pageOf(db.configs, params);
      const config = Object.assign(find(db.configs, data.id), sent(data), { updatedAt: new Date().toISOString() });
      return answer(config);
    }

    // ---- Pictures: the one that was chosen, still on the phone
    if (route === "/files") {
      const parts = (data as { getParts?: () => { fieldName?: string; uri?: string }[] }).getParts?.() ?? [];
      const fileName = parts.find((part) => part.uri)?.uri;
      return answer({ fileName: fileName ?? "", uploadedAt: new Date().toISOString() });
    }
    return undefined;
  }

  /** `undefined` when it is not something the admin app asks for. */
  return (url: string, method: string, data?: Data, params?: Params): unknown => {
    const found = serve(url, method, data ?? {}, { ...queryOf(url), ...params });
    // A copy, as over the network: the app would not notice a change in a row that it already holds
    return found === undefined ? undefined : JSON.parse(JSON.stringify(found));
  };
}
