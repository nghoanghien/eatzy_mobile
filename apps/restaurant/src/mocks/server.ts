import type {
  HttpRequest,
  HttpResponse,
  Method,
} from "../services/restaurant-api/contracts";
import {
  isRecord,
  RestaurantApiError,
} from "../services/restaurant-api/errors";
import { buildUrl } from "../services/restaurant-api/transport";
import { createFixtures } from "./fixtures";
import { pageOrders } from "./paging";
import queryString from "query-string";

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
  private sessions = new Map<number, MockSession>();
  private sequence = 0;
  private faults: MockFault[] = [];
  readonly calls: RequestTrace[] = [];

  constructor(private readonly now: () => number = Date.now) {}

  reset(options: { emptyOrders?: boolean } = {}): void {
    this.db = createFixtures();
    if (options.emptyOrders) this.db.orders = [];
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
      // query-string is already a declared Restaurant dependency.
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
        throw new RestaurantApiError("Ứng dụng chưa được hỗ trợ.", 400);
      const cookieName = namespace
        ? "refresh_token_restaurant"
        : "refresh_token";

      if (url.pathname === "/api/v1/auth/login" && request.method === "POST") {
        if (utf8Length(JSON.stringify(request.body) ?? "") > 64 * 1024)
          throw new RestaurantApiError("Dữ liệu đăng nhập quá lớn.", 413);
        if (
          !isRecord(request.body) ||
          typeof request.body.username !== "string" ||
          typeof request.body.password !== "string"
        ) {
          return this.reply(400, null, [
            "Email không hợp lệ.",
            "Mật khẩu không hợp lệ.",
          ]);
        }
        const { username, password } = request.body;
        const account = this.db.accounts.find(
          (item) => item.user.email === username && item.password === password,
        );
        if (!account)
          throw new RestaurantApiError("Email hoặc mật khẩu không đúng.", 401);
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
          throw new RestaurantApiError("Refresh chỉ sử dụng cookie.", 400);
        const session = [...this.sessions.values()].find(
          (item) => cookie === `${cookieName}=${item.cookie}`,
        );
        if (!session || session.refreshExpiresAt <= this.now())
          throw new RestaurantApiError("Phiên đăng nhập đã hết hạn.", 401);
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

      const token = authorization?.startsWith("Bearer ")
        ? authorization.slice(7)
        : undefined;
      const session = [...this.sessions.values()].find(
        (item) => item.access === token,
      );
      if (!session || session.accessExpiresAt <= this.now())
        throw new RestaurantApiError("Phiên đăng nhập không còn hợp lệ.", 401);
      const account = this.db.accounts.find(
        (item) => item.user.id === session.userId,
      )!;

      if (url.pathname === "/api/v1/auth/account" && request.method === "GET")
        return this.reply(200, { user: account.user });
      if (url.pathname === "/api/v1/auth/logout" && request.method === "POST") {
        this.sessions.delete(session.userId);
        // Provisional web wrapper-compatible success. Backend success status
        // still needs confirmation; the client also handles HTTP 204 safely.
        const response = this.reply(200, null);
        response.headers["set-cookie"] =
          `${cookieName}=; Max-Age=0; HttpOnly; Secure; Path=/`;
        return response;
      }
      if (account.user.role.name !== "RESTAURANT" || !account.restaurantId)
        throw new RestaurantApiError(
          "Không có quyền truy cập dữ liệu nhà hàng.",
          403,
        );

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
        request.method === "GET"
      ) {
        const restaurant = this.db.restaurants.find(
          (item) => item.id === account.restaurantId,
        );
        if (!restaurant)
          throw new RestaurantApiError("Không tìm thấy nhà hàng.", 404);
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
          throw new RestaurantApiError("Không tìm thấy nhà hàng.", 404);
        return this.reply(200, { status: restaurant.status });
      }
      if (
        ["/api/v1/restaurants/open", "/api/v1/restaurants/close"].includes(
          url.pathname,
        ) &&
        request.method === "POST"
      ) {
        throw new RestaurantApiError(
          "Thao tác cập nhật cửa hàng chưa được hỗ trợ.",
          501,
        );
      }
      const detail = /^\/api\/v1\/orders\/([1-9]\d*)$/.exec(url.pathname);
      if (detail && request.method === "GET") {
        const order = this.db.orders.find(
          (item) => item.id === Number(detail[1]),
        );
        if (!order)
          throw new RestaurantApiError("Không tìm thấy đơn hàng.", 404);
        if (order.restaurant.id !== account.restaurantId)
          throw new RestaurantApiError("Không có quyền xem đơn hàng này.", 403);
        return this.reply(200, order);
      }
      const mutation =
        /^\/api\/v1\/orders\/([1-9]\d*)\/restaurant\/(accept|ready|reject)$/.exec(
          url.pathname,
        );
      if (mutation && request.method === "PATCH") {
        throw new RestaurantApiError(
          "Thao tác cập nhật đơn hàng chưa được hỗ trợ.",
          501,
        );
      }
      // Method is part of the route identity. Unknown routes never return a
      // default entity or an unrelated broad-regex handler's success.
      throw new RestaurantApiError("API này chưa được hỗ trợ.", 404);
    } catch (error) {
      if (error instanceof RestaurantApiError)
        return this.reply(error.status, null, error.message);
      throw error;
    }
  }
}
