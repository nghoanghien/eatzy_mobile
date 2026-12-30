import type { HttpRequest, RestaurantDto } from "@repo/types/restaurant-contract/contracts";
import { isRecord, RestaurantApiError } from "@repo/types/restaurant-contract/errors";
import { validateStorePatch } from "@repo/types/restaurant-contract/store";
import type { MockAccount } from "./fixtures";

interface Db {
  accounts: MockAccount[];
  restaurants: RestaurantDto[];
}
type Answer = { status: number; data: unknown } | undefined;

const CODE = "123456";
/** Nobody looks at the applications of the sample data: they are approved by themselves after this long. */
const REVIEW_MS = 20_000;
const TYPES = ["Rice", "Noodles", "Phở", "Bánh mì", "Coffee & Tea", "Fast food", "Desserts", "Vegetarian"].map(
  (name, i) => ({ id: i + 1, name }),
);

/** A new account for the owner of a store, and what they send in to open it. */
export class MockSignUp {
  private sentAt = new Map<number, number>();

  constructor(
    private readonly now: () => number,
    private readonly db: () => Db,
  ) {}

  /** Before anybody is signed in. */
  anonymous({ method, body }: HttpRequest, path: string): Answer {
    if (method !== "POST" || !/^\/api\/v1\/(auth\/register\/restaurant|email\/(verify-otp|resend))$/.test(path)) return;
    const { accounts } = this.db();
    const { email, password, otpCode } = isRecord(body) ? body : {};
    if (typeof email !== "string" || !email.includes("@"))
      throw new RestaurantApiError("Enter your email address", 400);
    const known = accounts.find(({ user }) => user.email.toLowerCase() === email.toLowerCase());
    if (path.endsWith("/restaurant")) {
      if (known) throw new RestaurantApiError(`Email already exists: ${email}`, 400);
      if (typeof password !== "string" || password.length < 6) throw new RestaurantApiError("Enter a password", 400);
      const id = Math.max(...accounts.map(({ user }) => user.id)) + 1;
      const user = { id, email, name: email.split("@")[0]!, role: { id: 3, name: "RESTAURANT" } };
      accounts.push({ user, password, isUnconfirmed: true });
      return { status: 201, data: user };
    }
    if (path.endsWith("/resend")) return { status: 200, data: null };
    if (!known || otpCode !== CODE) throw new RestaurantApiError("That code is not right", 400);
    delete known.isUnconfirmed;
    return { status: 200, data: { success: true } };
  }

  /** Of an owner whose store is not open to customers yet. */
  owner({ method, body }: HttpRequest, path: string, account: MockAccount): Answer {
    if (account.user.role.name !== "RESTAURANT") return;
    if (path === "/api/v1/restaurant-types" && method === "GET") return { status: 200, data: { result: TYPES } };
    const { restaurants } = this.db();
    if (path === "/api/v1/restaurants" && method === "POST") {
      if (account.restaurantId) throw new RestaurantApiError("Owner already has a restaurant", 400);
      const id = Math.max(...restaurants.map((store) => store.id)) + 1;
      const store = { id, slug: `store-${id}`, status: "PENDING" };
      restaurants.push({ ...store, ...this.read(body) } as RestaurantDto);
      account.restaurantId = id;
      this.sentAt.set(id, this.now());
      return { status: 201, data: restaurants.at(-1) };
    }
    if (path !== "/api/v1/restaurants/my-restaurant") return;
    if (!account.restaurantId) return { status: 200, data: null };
    const store = restaurants.find(({ id }) => id === account.restaurantId);
    if (method === "PUT" && store?.status === "REJECTED") {
      Object.assign(store, this.read(body), { status: "PENDING", rejectionReason: undefined });
      this.sentAt.set(store.id, this.now());
      return { status: 200, data: store };
    }
    if (method === "GET" && store?.status === "PENDING") {
      const sentAt = this.sentAt.get(store.id);
      if (sentAt !== undefined && this.now() - sentAt >= REVIEW_MS) store.status = "APPROVED";
    }
    return;
  }

  private read(body: unknown) {
    const { restaurantTypes, ...patch } = isRecord(body) ? body : {};
    const [chosen] = Array.isArray(restaurantTypes) ? restaurantTypes : [];
    const type = TYPES.find(({ id }) => id === (isRecord(chosen) ? chosen.id : undefined));
    return { ...validateStorePatch(patch), ...(type ? { restaurantTypes: type } : {}) };
  }

  /** What an administrator would do. */
  refuse(restaurantId: number, rejectionReason: string) {
    const store = this.db().restaurants.find(({ id }) => id === restaurantId);
    if (store) Object.assign(store, { status: "REJECTED", rejectionReason });
  }
}
