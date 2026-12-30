import type {
  HttpRequest,
  HttpResponse,
  Method,
} from "@repo/types/restaurant-contract/contracts";
import {
  isRecord,
  RestaurantApiError,
} from "@repo/types/restaurant-contract/errors";
import { buildUrl } from "@repo/types/restaurant-contract/http";
import { createFixtures } from "./fixtures";
import { pageOrders } from "./paging";
import queryString from "./query";
import { applyKitchenAction } from "./kitchen";
import { MockInbox } from "./inbox";
import { MockMenu } from "./menu";
import { MockReviews } from "./reviews";
import { MockAdvisor } from "./advisor";
import { MockOps } from "./ops";
import { handleStaff, requireRight, RIGHTS, roleOf } from "./staff";
import { MockSignUp } from "./signup";
import { Traffic } from "./traffic";
import { validateStorePatch } from "@repo/types/restaurant-contract/store";
import { ContractValidationError } from "@repo/types/restaurant-contract/schema";
import {
  reportFull,
  reportMenu,
  reportOrders,
  reportRevenue,
  scopedReportOrders,
} from "./reports";
import { walletSeed, pageLedger } from "./wallet";
import type { InboxItem } from "@repo/types/restaurant-contract/notifications";
import type {
  ConnectEvents,
  Destination,
} from "@repo/types/restaurant-contract/events";

type MockSession = {
  id: number;
  userId: number;
  access: string;
  cookie: string;
  accessExpiresAt: number;
  refreshExpiresAt: number;
};
export type MockFault = {
  method: Method;
  path: string;
  status?: number;
  message?: string | string[];
  latencyMs?: number;
  timeoutAfterCommit?: boolean;
  response?: HttpResponse;
};
export type RequestTrace = {
  method: Method;
  path: string;
  hasAuthorization: boolean;
  hasCookie: boolean;
  namespace?: string;
  bodyKeys: string[];
};

function utf8Length(text: string): number {
  let bytes = 0;
  for (const char of text) {
    const code = char.codePointAt(0)!;
    bytes += code < 0x80 ? 1 : code < 0x800 ? 2 : code < 0x10000 ? 3 : 4;
  }
  return bytes;
}

export class RestaurantMockServer {
  private db = createFixtures();
  private menu = new MockMenu();
  private sessions = new Map<number, MockSession>();
  private sequence = 0;
  private faults: MockFault[] = [];
  readonly calls: RequestTrace[] = [];
  private inbox: MockInbox;
  private reviews: MockReviews;
  private advisor: MockAdvisor;
  private ops: MockOps;
  readonly signUp: MockSignUp;
  private eventOnline = true;
  private eventListeners = new Set<{
    token: string;
    event: Parameters<ConnectEvents>[1];
    state: Parameters<ConnectEvents>[2];
  }>();
  private lastEvent = new Map<number, InboxItem["notification"]>();

  constructor(private readonly now: () => number = Date.now) {
    this.inbox = new MockInbox(now);
    this.reviews = new MockReviews(now, this.db.orders);
    this.advisor = new MockAdvisor(now);
    this.ops = new MockOps(now);
    this.signUp = new MockSignUp(now, () => this.db);
  }

  connectEvents: ConnectEvents = (token, event, state) => {
    const connection = { token, event, state };
    this.eventListeners.add(connection);
    const valid = [...this.sessions.values()].some(
      (session) =>
        session.access === token && session.accessExpiresAt > this.now(),
    );
    state(valid && this.eventOnline ? "connected" : "disconnected");
    return () => {
      this.eventListeners.delete(connection);
    };
  };
  setEventOnline(online: boolean) {
    this.eventOnline = online;
    for (const connection of this.eventListeners) {
      const valid = [...this.sessions.values()].some(
        (session) =>
          session.access === connection.token &&
          session.accessExpiresAt > this.now(),
      );
      connection.state(online && valid ? "connected" : "disconnected");
    }
  }
  private publishEvent(userId: number, payload: InboxItem["notification"]) {
    this.lastEvent.set(userId, payload);
    for (const connection of this.eventListeners) {
      const valid = [...this.sessions.values()].some(
        (session) =>
          session.userId === userId &&
          session.access === connection.token &&
          session.accessExpiresAt > this.now(),
      );
      if (valid && this.eventOnline)
        connection.event(
          payload.destination as Destination,
          JSON.parse(JSON.stringify(payload)),
        );
    }
  }
  notify(
    userId: number,
    payload: Omit<InboxItem["notification"], "notificationId" | "timestamp">,
  ) {
    const item = this.inbox.add(userId, payload);
    this.publishEvent(userId, item.notification);
    return item;
  }
  repeatLastEvent(userId: number) {
    const payload = this.lastEvent.get(userId);
    if (payload) this.publishEvent(userId, payload);
  }
  private orderEvent(id: number) {
    const order = this.db.orders.find((item) => item.id === id);
    if (!order) return;
    // Everybody who works there now
    for (const { user, staff, restaurantId } of this.db.accounts)
      if (restaurantId === order.restaurant.id && staff?.isActive !== false)
      this.notify(user.id, {
        type: "ORDER_STATUS_CHANGED",
        message: `Order #${id}: ${order.orderStatus}`,
        destination: "/user/queue/orders",
        orderId: id,
        orderStatus: order.orderStatus,
      });
  }
  newOrder(restaurantId = 1): number {
    const template = createFixtures().orders.find(
      (order) => order.restaurant.id === restaurantId,
    );
    if (!template) throw new RestaurantApiError("This store does not exist.", 404);
    const order = JSON.parse(JSON.stringify(template)) as typeof template;
    order.id = Math.max(...this.db.orders.map((item) => item.id), 2000) + 1;
    order.createdAt = new Date(this.now()).toISOString();
    this.db.orders.push(order);
    this.orderEvent(order.id);
    return order.id;
  }
  /** Orders come in and drivers come for them, for as long as the app runs. */
  startTraffic(restaurantId = 1) {
    const traffic = new Traffic(this.db.orders, restaurantId, this.now, (id) => this.orderEvent(id));
    return setInterval(() => traffic.tick(), 1000);
  }
  settleOrder(id: number, net: number | null, commission: number | null) {
    if (
      ![net, commission].every(
        (value) => value === null || (Number.isFinite(value) && value >= 0),
      )
    )
      throw new RestaurantApiError("The snapshot is not valid.", 400);
    const order = this.db.orders.find((item) => item.id === id);
    if (!order) throw new RestaurantApiError("The order was not found.", 404);
    order.restaurantNetEarning = net ?? undefined;
    order.restaurantCommissionAmount = commission ?? undefined;
    this.orderEvent(id);
  }
  newReview(restaurantId = 1, rating = 5) {
    const template = this.db.orders.find(
      (order) => order.restaurant.id === restaurantId,
    );
    if (!template) throw new RestaurantApiError("The store was not found.", 404);
    const order = JSON.parse(JSON.stringify(template)) as typeof template;
    order.id = Math.max(2000, ...this.db.orders.map((order) => order.id)) + 1;
    order.createdAt = new Date(this.now()).toISOString();
    order.orderStatus = "DELIVERED";
    order.paymentStatus = "PAID";
    const reviewId = this.reviews.add(restaurantId, order, rating);
    this.db.orders.push(order);
    return reviewId;
  }

  reset(
    options: {
      emptyOrders?: boolean;
      orderCountPerRestaurant?: number;
      hasFullMenu?: boolean;
    } = {},
  ): void {
    const count = options.orderCountPerRestaurant ?? 5;
    if (!Number.isInteger(count) || count < 0 || count > 500)
      throw new RestaurantApiError("The number of sample orders is not valid.", 400);
    this.db = createFixtures(count);
    this.menu = new MockMenu();
    if (options.hasFullMenu) this.menu.fill();
    this.advisor = new MockAdvisor(this.now);
    this.ops = new MockOps(this.now);
    this.inbox = new MockInbox(this.now);
    this.lastEvent.clear();
    if (options.emptyOrders) this.db.orders = [];
    this.reviews = new MockReviews(this.now, this.db.orders);
    this.sessions.clear();
    this.faults = [];
    this.calls.length = 0;
    // Do not reuse token IDs: stale clients must not acquire a new session
    // simply because a deterministic fixture has been reset.
  }
  enqueueFault(fault: MockFault): void {
    this.faults.push({ ...fault });
  }
  takeFault(request: HttpRequest): MockFault | undefined {
    const index = this.faults.findIndex(
      (fault) => fault.method === request.method && fault.path === request.path,
    );
    return index < 0 ? undefined : this.faults.splice(index, 1)[0];
  }
  expireAccess(userId: number): void {
    const session = this.sessions.get(userId);
    if (session) session.accessExpiresAt = this.now() - 1;
  }
  revoke(userId: number): void {
    this.sessions.delete(userId);
  }

  // Dev/test-only actors. No driver controls are exposed in Restaurant UI.
  driverScenario(
    id: number,
    event: "offer" | "expire" | "accept" | "pickup" | "arrive" | "deliver",
    driverId = 301,
  ): void {
    const order = this.db.orders.find((item) => item.id === id);
    if (!order) throw new RestaurantApiError("The order was not found.", 404);
    const allowed =
      event === "pickup"
        ? ["READY"]
        : event === "arrive"
          ? ["PICKED_UP"]
          : event === "deliver"
            ? ["ARRIVED"]
            : ["PREPARING", "DRIVER_ASSIGNED", "READY"];
    if (!allowed.includes(order.orderStatus))
      throw new RestaurantApiError("The order is not in this step.", 409);
    if (event === "offer") {
      order.driver = { id: driverId, name: `Tài xế mẫu ${driverId}` };
      order.assignedAt = new Date(this.now()).toISOString();
      order.driverOfferExpiresAt = new Date(this.now() + 30000).toISOString();
    } else if (event === "expire") {
      if (!order.assignedAt)
        throw new RestaurantApiError("There is no open offer.", 409);
      delete order.driver;
      delete order.assignedAt;
      order.driverOfferExpiresAt = null;
    } else {
      if (
        event === "accept" &&
        (!order.assignedAt ||
          !order.driverOfferExpiresAt ||
          Date.parse(order.driverOfferExpiresAt) <= this.now())
      )
        throw new RestaurantApiError("This offer is no longer valid.", 409);
      if (
        !order.driver ||
        ((event === "pickup" || event === "arrive" || event === "deliver") &&
          order.assignedAt)
      )
        throw new RestaurantApiError("The driver has not taken the order yet.", 409);
      delete order.assignedAt;
      order.driverOfferExpiresAt = null;
      if (event === "pickup") order.orderStatus = "PICKED_UP";
      if (event === "arrive") order.orderStatus = "ARRIVED";
      if (event === "deliver") {
        order.orderStatus = "DELIVERED";
        order.paymentStatus = "PAID";
        order.deliveredAt = new Date(this.now()).toISOString();
      }
    }
    this.orderEvent(id);
  }

  reply(
    status: number,
    data: unknown = null,
    message: string | string[] = "OK",
  ): HttpResponse {
    return {
      status,
      headers: { "content-type": "application/json" },
      body: {
        statusCode: status,
        error: status < 400 ? null : "Request failed",
        message,
        data,
      },
    };
  }

  handle(request: HttpRequest): HttpResponse {
    try {
      // RN 0.76's built-in URL.pathname and URLSearchParams.get throw at runtime.
      // Parse query data without a browser or an app-owned dependency.
      const parsed = queryString.parseUrl(
        buildUrl("https://restaurant.mock", request),
      );
      const url = {
        pathname: parsed.url.slice("https://restaurant.mock".length),
      };
      const authorization = request.headers?.Authorization;
      const cookie = request.headers?.Cookie;
      const namespace = request.headers?.["X-Eatzy-App"];
      this.calls.push({
        method: request.method,
        path: url.pathname,
        hasAuthorization: Boolean(authorization),
        hasCookie: Boolean(cookie),
        namespace,
        bodyKeys: isRecord(request.body) ? Object.keys(request.body) : [],
      });
      if (this.calls.length > 100) this.calls.shift();
      if (namespace !== undefined && namespace !== "restaurant")
        throw new RestaurantApiError("This app is not supported.", 400);
      const cookieName = namespace
        ? "refresh_token_restaurant"
        : "refresh_token";

      if (url.pathname === "/api/v1/auth/login" && request.method === "POST") {
        if (utf8Length(JSON.stringify(request.body) ?? "") > 64 * 1024)
          throw new RestaurantApiError("The login data is too large.", 413);
        if (
          !isRecord(request.body) ||
          typeof request.body.username !== "string" ||
          typeof request.body.password !== "string"
        ) {
          return this.reply(400, null, [
            "Enter a valid email address.",
            "Enter a valid password.",
          ]);
        }
        const { username, password } = request.body;
        const account = this.db.accounts.find(
          (item) => item.user.email === username && item.password === password,
        );
        if (!account)
          throw new RestaurantApiError("Wrong email or password.", 401);
        if (account.staff?.isActive === false)
          throw new RestaurantApiError("This account is locked.", 401);
        if (account.isUnconfirmed)
          throw new RestaurantApiError("This account is not active yet.", 401);
        const id = ++this.sequence;
        const session: MockSession = {
          id,
          userId: account.user.id,
          access: `mock-access-${id}`,
          cookie: `mock-cookie-${id}`,
          accessExpiresAt: this.now() + 60000,
          refreshExpiresAt: this.now() + 600000,
        };
        // One active server session per account; a second login replaces it.
        this.sessions.set(account.user.id, session);
        const response = this.reply(200, {
          access_token: session.access,
          user: account.user,
        });
        response.headers["set-cookie"] =
          `${cookieName}=${session.cookie}; HttpOnly; Secure; Path=/`;
        return response;
      }

      if (url.pathname === "/api/v1/auth/refresh" && request.method === "GET") {
        if (authorization || request.body !== undefined)
          throw new RestaurantApiError("The refresh only takes the cookie.", 400);
        const session = [...this.sessions.values()].find(
          (item) => cookie === `${cookieName}=${item.cookie}`,
        );
        if (!session || session.refreshExpiresAt <= this.now())
          throw new RestaurantApiError("Your session has expired.", 401);
        const account = this.db.accounts.find(
          (item) => item.user.id === session.userId,
        )!;
        const id = ++this.sequence;
        session.access = `mock-access-${id}`;
        session.cookie = `mock-cookie-${id}`;
        session.accessExpiresAt = this.now() + 60000;
        session.refreshExpiresAt = this.now() + 600000;
        const response = this.reply(200, {
          access_token: session.access,
          user: account.user,
        });
        response.headers["set-cookie"] =
          `${cookieName}=${session.cookie}; HttpOnly; Secure; Path=/`;
        return response;
      }

      const recovery = /^\/api\/v1\/auth\/password\/(forgot|check|reset)$/.exec(
        url.pathname,
      )?.[1];
      if (recovery && request.method === "POST") {
        const code = isRecord(request.body) ? request.body.code : undefined;
        if (recovery !== "forgot" && code !== "123456")
          throw new RestaurantApiError("That code is not right", 400);
        return this.reply(200, null);
      }
      const signedUp = this.signUp.anonymous(request, url.pathname);
      if (signedUp) return this.reply(signedUp.status, signedUp.data);

      const token = authorization?.startsWith("Bearer ")
        ? authorization.slice(7)
        : undefined;
      const session = [...this.sessions.values()].find(
        (item) => item.access === token,
      );
      if (!session || session.accessExpiresAt <= this.now())
        throw new RestaurantApiError("Your session is no longer valid.", 401);
      const account = this.db.accounts.find(
        (item) => item.user.id === session.userId,
      )!;

      if (url.pathname === "/api/v1/auth/account" && request.method === "GET")
        return this.reply(200, { user: account.user });
      if (
        url.pathname === "/api/v1/auth/password/change" &&
        request.method === "POST"
      )
        return this.reply(200, null);
      if (url.pathname === "/api/v1/auth/logout" && request.method === "POST") {
        this.sessions.delete(session.userId);
        // Provisional web wrapper-compatible success. Backend success status
        // still needs confirmation; the client also handles HTTP 204 safely.
        const response = this.reply(200, null);
        response.headers["set-cookie"] =
          `${cookieName}=; Max-Age=0; HttpOnly; Secure; Path=/`;
        return response;
      }
      if (url.pathname === "/api/v1/notifications" && request.method === "GET")
        return this.reply(200, this.inbox.list(session.userId, parsed.query));
      if (
        url.pathname === "/api/v1/notifications/read-all" &&
        request.method === "PUT"
      ) {
        if (request.body !== undefined)
          throw new RestaurantApiError("This request takes no body.", 400);
        this.inbox.read(session.userId);
        return { status: 204, headers: {} };
      }
      const readNotification =
        /^\/api\/v1\/notifications\/([1-9]\d*)\/read$/.exec(url.pathname);
      if (readNotification && request.method === "PUT") {
        if (request.body !== undefined)
          throw new RestaurantApiError("This request takes no body.", 400);
        this.inbox.read(session.userId, Number(readNotification[1]));
        return { status: 204, headers: {} };
      }
      const applied = this.signUp.owner(request, url.pathname, account);
      if (applied) return this.reply(applied.status, applied.data);
      if (account.user.role.name !== "RESTAURANT" || !account.restaurantId)
        throw new RestaurantApiError(
          "You cannot use the data of a store.",
          403,
        );
      requireRight(account, request.method, url.pathname);
      const staffResponse = handleStaff(
        this.db.accounts,
        account,
        request,
        url.pathname,
        this.now,
        (userId) => this.revoke(userId),
      );
      if (staffResponse) return this.reply(staffResponse.status, staffResponse.data);

      if (
        request.method === "GET" &&
        [
          "/api/v1/wallets/my-wallet",
          "/api/v1/wallet-transactions/my-transactions",
        ].includes(url.pathname)
      ) {
        const finance = walletSeed(
          account.user.id,
          account.restaurantId,
          this.db.orders,
        );
        if (url.pathname === "/api/v1/wallets/my-wallet") {
          if (Object.keys(parsed.query).length)
            throw new RestaurantApiError("The wallet takes no parameters.", 400);
          return this.reply(200, finance.wallet);
        }
        return this.reply(200, pageLedger(finance.entries, parsed.query));
      }
      const reportPath =
        /^\/api\/v1\/restaurants\/reports\/(full|revenue|orders|menu)$/.exec(
          url.pathname,
        );
      if (reportPath && request.method === "GET") {
        const orders = this.db.orders.filter(
          (order) => order.restaurant.id === account.restaurantId,
        );
        if (reportPath[1] === "menu") {
          if (Object.keys(parsed.query).length)
            throw new RestaurantApiError("The menu report takes no dates.", 400);
          return this.reply(
            200,
            reportMenu(orders, this.menu.snapshot(account.restaurantId)),
          );
        }
        const scoped = scopedReportOrders(orders, parsed.query);
        if (reportPath[1] === "orders")
          return this.reply(200, reportOrders(scoped));
        if (reportPath[1] === "revenue")
          return this.reply(200, reportRevenue(scoped));
        const scopedIds = new Set(scoped.map((order) => order.id));
        return this.reply(
          200,
          reportFull(
            scoped,
            this.reviews
              .snapshot(account.restaurantId)
              .filter((review) => scopedIds.has(review.order.id)),
          ),
        );
      }

      const reviewResponse = this.reviews.handle(
        request,
        url.pathname,
        parsed.query,
        account.restaurantId,
      );
      if (reviewResponse) return this.reply(200, reviewResponse.data);
      if (url.pathname === "/api/v1/files" && request.method === "POST") {
        const file = isRecord(request.body) ? request.body.file : undefined;
        // Pictures stay where they are on the phone
        return this.reply(200, {
          fileName: isRecord(file) ? file.uri : undefined,
        });
      }
      const menuResponse = this.menu.handle(
        request,
        url.pathname,
        account.restaurantId,
      );
      if (menuResponse) return this.reply(200, menuResponse.data);
      const opsResponse = this.ops.handle(
        request,
        url.pathname,
        parsed.query,
        account.restaurantId,
        this.menu.snapshot(account.restaurantId),
      );
      if (opsResponse) return this.reply(200, opsResponse.data);
      const advice = this.advisor.handle(
        request,
        url.pathname,
        account.restaurantId,
      );
      // Not wrapped, like the service itself
      if (advice)
        return {
          status: 200,
          headers: { "content-type": "application/json" },
          body: advice.body,
        };
      if (
        url.pathname === "/api/v1/orders/my-restaurant" &&
        request.method === "GET"
      ) {
        return this.reply(
          200,
          pageOrders(
            this.db.orders.filter(
              (order) => order.restaurant.id === account.restaurantId,
            ),
            parsed.query,
          ),
        );
      }
      if (
        url.pathname === "/api/v1/restaurants/my-restaurant" &&
        request.method === "PUT"
      ) {
        const restaurant = this.db.restaurants.find(
          (item) => item.id === account.restaurantId,
        );
        if (!restaurant)
          throw new RestaurantApiError("The store was not found.", 404);
        const patch = validateStorePatch(request.body);
        Object.assign(restaurant, patch);
        return this.reply(200, restaurant);
      }
      if (
        url.pathname === "/api/v1/restaurants/my-restaurant" &&
        request.method === "GET"
      ) {
        const restaurant = this.db.restaurants.find(
          (item) => item.id === account.restaurantId,
        );
        if (!restaurant)
          throw new RestaurantApiError("The store was not found.", 404);
        return this.reply(200, restaurant);
      }
      if (
        url.pathname === "/api/v1/restaurants/my-restaurant/status" &&
        request.method === "GET"
      ) {
        const restaurant = this.db.restaurants.find(
          (item) => item.id === account.restaurantId,
        );
        if (!restaurant)
          throw new RestaurantApiError("The store was not found.", 404);
        return this.reply(200, { status: restaurant.status });
      }
      if (
        ["/api/v1/restaurants/open", "/api/v1/restaurants/close"].includes(
          url.pathname,
        ) &&
        request.method === "POST"
      ) {
        const restaurant = this.db.restaurants.find(
          (item) => item.id === account.restaurantId,
        );
        if (!restaurant)
          throw new RestaurantApiError("The store was not found.", 404);
        if (!isRecord(request.body) || Object.keys(request.body).length)
          throw new RestaurantApiError("The body must be {}.", 400);
        restaurant.status = url.pathname.endsWith("/open") ? "OPEN" : "CLOSED";
        return this.reply(200, restaurant);
      }
      const detail = /^\/api\/v1\/orders\/([1-9]\d*)$/.exec(url.pathname);
      if (detail && request.method === "GET") {
        const order = this.db.orders.find(
          (item) => item.id === Number(detail[1]),
        );
        if (!order)
          throw new RestaurantApiError("The order was not found.", 404);
        if (order.restaurant.id !== account.restaurantId)
          throw new RestaurantApiError("This order belongs to another store.", 403);
        return this.reply(200, order);
      }
      const mutation =
        /^\/api\/v1\/orders\/([1-9]\d*)\/restaurant\/(accept|ready|reject)$/.exec(
          url.pathname,
        );
      if (mutation && request.method === "PATCH") {
        const order = this.db.orders.find(
          (item) => item.id === Number(mutation[1]),
        );
        if (!order)
          throw new RestaurantApiError("The order was not found.", 404);
        if (order.restaurant.id !== account.restaurantId)
          throw new RestaurantApiError("This order belongs to another store.", 403);
        if (
          !isRecord(request.body) ||
          Object.keys(parsed.query).length ||
          Object.keys(request.body).some(
            (key) =>
              key !== (mutation[2] === "reject" ? "cancellationReason" : ""),
          )
        )
          throw new RestaurantApiError("The body is not valid.", 400);
        const reason = request.body.cancellationReason;
        if (mutation[2] === "reject" && typeof reason !== "string")
          throw new RestaurantApiError(
            "The reason is missing.",
            400,
          );
        applyKitchenAction(
          order,
          mutation[2]!,
          typeof reason === "string" ? reason : undefined,
        );
        this.orderEvent(order.id);
        return this.reply(200, order);
      }
      // Method is part of the route identity. Unknown routes never return a
      // default entity or an unrelated broad-regex handler's success.
      throw new RestaurantApiError("This API is not supported.", 404);
    } catch (error) {
      if (error instanceof ContractValidationError)
        return this.reply(400, null, error.message);
      if (error instanceof RestaurantApiError)
        return this.reply(error.status, null, error.message);
      throw error;
    }
  }
}
