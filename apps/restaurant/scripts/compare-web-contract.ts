import { execFileSync } from "node:child_process";
import path from "node:path";
import Module from "node:module";
import assert from "node:assert/strict";
import ts from "typescript";
import { readFileSync } from "node:fs";
import { createRestaurantApi, RestaurantSession } from "@repo/api/restaurant";
import type {
  HttpRequest,
  Decoder,
} from "@repo/types/restaurant-contract/contracts";

const args = process.argv.slice(2).filter((value) => value !== "--");
const repo = args[0],
  ref = args[1] ?? "feat/enrich-mock-data-and-report-fix";
if (!repo)
  throw Error(
    "Usage: pnpm --filter restaurant compare:web -- <web-repo> [ref]",
  );
const revision = execFileSync("git", ["-C", repo, "rev-parse", ref], {
  encoding: "utf8",
}).trim();

function source(file: string) {
  return execFileSync("git", ["-C", repo!, "show", `${revision}:${file}`], {
    encoding: "utf8",
  });
}
// Compare declaration tokens, including optional markers and null unions, without
// depending on formatting, comments or string-literal quote style.
function declarations(input: string) {
  const tree = ts.createSourceFile(
    "contract.ts",
    input,
    ts.ScriptTarget.Latest,
    true,
  );
  const printer = ts.createPrinter({ removeComments: true });
  const result = new Map<string, string[]>();
  for (const node of tree.statements) {
    if (!ts.isTypeAliasDeclaration(node) && !ts.isInterfaceDeclaration(node))
      continue;
    const body = ts.isTypeAliasDeclaration(node)
      ? printer.printNode(ts.EmitHint.Unspecified, node.type, tree)
      : `{${node.members.map((member) => printer.printNode(ts.EmitHint.Unspecified, member, tree)).join("\n")}}`;
    const scanner = ts.createScanner(
      ts.ScriptTarget.Latest,
      true,
      ts.LanguageVariant.Standard,
      body,
    );
    const tokens: string[] = [];
    for (
      let token = scanner.scan();
      token !== ts.SyntaxKind.EndOfFileToken;
      token = scanner.scan()
    ) {
      tokens.push(
        `${token}:${token === ts.SyntaxKind.StringLiteral ? scanner.getTokenValue() : scanner.getTokenText()}`,
      );
    }
    result.set(node.name.text, tokens);
  }
  return result;
}
function compareDeclarations(
  webFile: string,
  localFile: string,
  names?: string[],
  aliases: Record<string, string> = {},
) {
  const web = declarations(source(webFile));
  const local = declarations(
    readFileSync(path.resolve(__dirname, "../../..", localFile), "utf8"),
  );
  for (const name of names ?? [...web.keys()]) {
    assert.ok(
      web.has(name) && local.has(aliases[name] ?? name),
      `Missing DTO ${name}`,
    );
    assert.deepEqual(
      local.get(aliases[name] ?? name),
      web.get(name),
      `DTO ${name}`,
    );
    console.log(`PASS DTO ${name}`);
  }
}
type Captured = {
  method: string;
  path: string;
  query?: Record<string, unknown>;
  body?: unknown;
};
let webCalls: Captured[] = [];
const http = Object.fromEntries(
  ["get", "post", "put", "patch", "delete"].map((method) => [
    method,
    async (
      url: string,
      body?: unknown,
      options?: { params?: Record<string, unknown> },
    ) => {
      const parsed = new URL(url, "https://contract.test");
      const query = {
        ...Object.fromEntries(parsed.searchParams),
        ...(method === "get"
          ? (body as { params?: Record<string, unknown> } | undefined)?.params
          : options?.params),
      };
      webCalls.push({
        method: method.toUpperCase(),
        path: parsed.pathname,
        ...(Object.keys(query).length ? { query } : {}),
        ...(method === "get" || body === undefined ? {} : { body }),
      });
      return { statusCode: 200, data: undefined };
    },
  ]),
);
const cache = new Map<string, any>();
function load(file: string): any {
  if (cache.has(file)) return cache.get(file);
  const source = execFileSync(
    "git",
    ["-C", repo!, "show", `${revision}:${file}`],
    { encoding: "utf8" },
  );
  const module = new Module(path.resolve(repo!, file));
  module.filename = path.resolve(repo!, file);
  module.require = (name: string) => {
    if (name === "./http" || name === "../http") return { http };
    if (!name.startsWith("."))
      throw Error(`Unexpected runtime dependency ${name} in ${file}`);
    return load(
      path.posix.normalize(path.posix.join(path.posix.dirname(file), name)) +
        ".ts",
    );
  };
  (module as any)._compile(
    ts.transpileModule(source, {
      compilerOptions: {
        target: ts.ScriptTarget.ES2020,
        module: ts.ModuleKind.CommonJS,
      },
    }).outputText,
    module.filename,
  );
  cache.set(file, module.exports);
  return module.exports;
}
class Recorder extends RestaurantSession {
  calls: Captured[] = [];
  constructor() {
    super({
      send: async () => {
        throw Error("Network disabled in contract comparison");
      },
    });
  }
  override async request<T>(
    request: HttpRequest & { decode: Decoder<T> },
  ): Promise<T> {
    this.calls.push({
      method: request.method,
      path: request.path,
      ...(request.query ? { query: request.query } : {}),
      ...(request.body === undefined ? {} : { body: request.body }),
    });
    return undefined as T;
  }
}
const recorder = new Recorder(),
  api = createRestaurantApi(recorder);
const order = load("packages/api/src/order/order.api.ts").orderApi;
const report = load("packages/api/src/report.ts").reportApi;
const wallet = load("packages/api/src/wallet/wallet.api.ts").walletApi;
const review = load("packages/api/src/review.ts").reviewApi;
const store = load(
  "packages/api/src/restaurant/restaurant-detail.api.ts",
).restaurantDetailApi;
const status = load(
  "packages/api/src/restaurant/restaurant.api.ts",
).restaurantApi;
const dish = load("packages/api/src/restaurant/dish.api.ts").dishApi;
const category = load(
  "packages/api/src/restaurant/menu-category.api.ts",
).menuCategoryApi;
const period = {
  startDate: "2026-12-01T00:00:00.000Z",
  endDate: "2026-12-02T00:00:00.000Z",
};
const clean = (value: unknown) => JSON.parse(JSON.stringify(value));
async function compare(
  name: string,
  web: () => Promise<unknown>,
  mobile: () => Promise<unknown>,
) {
  webCalls = [];
  recorder.calls = [];
  try {
    await web();
  } catch (error) {
    if (!webCalls.length) throw error;
  }
  try {
    await mobile();
  } catch (error) {
    if (!recorder.calls.length) throw error;
  }
  const normalize = (calls: Captured[]) =>
    calls.map((call) =>
      clean({
        ...call,
        query:
          call.query && Object.keys(clean(call.query)).length
            ? call.query
            : undefined,
      }),
    );
  assert.deepEqual(normalize(recorder.calls), normalize(webCalls), name);
  console.log(`PASS ${name}`);
}
async function main() {
  compareDeclarations(
    "packages/types/src/auth.ts",
    "packages/types/src/auth.ts",
    ["IReqLoginDTO", "IUserLogin", "IUserGetAccount"],
  );
  compareDeclarations(
    "packages/types/src/auth.ts",
    "packages/types/src/restaurant-contract/contracts.ts",
    ["IResLoginDTO"],
    { IResLoginDTO: "LoginResult" },
  );
  for (const file of [
    "backend.ts",
    "order-api.ts",
    "report.ts",
    "review.ts",
    "wallet/types.ts",
  ]) {
    compareDeclarations(
      `packages/types/src/${file}`,
      `packages/types/src/${file}`,
    );
  }
  for (const [file, names] of [
    [
      "restaurant-detail.api.ts",
      [
        "BackendMenuOptionDTO",
        "BackendMenuOptionGroupDTO",
        "BackendMenuDishDTO",
        "BackendDishCategoryDTO",
        "BackendRestaurantMenuDTO",
        "BackendRestaurantDetailDTO",
      ],
    ],
    ["dish.api.ts", ["BackendDishDTO"]],
    ["menu-category.api.ts", ["MenuCategoryDTO"]],
    ["restaurant.api.ts", ["ResRestaurantDTO"]],
  ] as const) {
    compareDeclarations(
      `packages/api/src/restaurant/${file}`,
      "packages/types/src/restaurant-contract/web-wire.ts",
      [...names],
    );
  }
  const auth = load("packages/api/src/auth.ts").authApi;
  const user = {
    id: 101,
    email: "restaurant.a@example.test",
    name: "Owner",
    role: { id: 3, name: "RESTAURANT" },
  };
  const authSession = new RestaurantSession({
    send: async (request) => {
      recorder.calls.push({
        method: request.method,
        path: request.path,
        ...(request.body === undefined ? {} : { body: request.body }),
      });
      return {
        status: 200,
        headers: {},
        body: {
          statusCode: 200,
          data: request.path.endsWith("/logout")
            ? undefined
            : request.path.endsWith("/account")
              ? { user }
              : { access_token: "test-only", user },
        },
      };
    },
  });
  const credentials = { username: user.email, password: "test-only" };
  await compare(
    "auth.login",
    () => auth.login(credentials),
    () => authSession.login(credentials),
  );
  await compare(
    "auth.refresh",
    () => auth.refreshToken(),
    () => authSession.refresh(),
  );
  await compare(
    "auth.account",
    () => auth.getAccount(),
    () =>
      authSession.request({
        method: "GET",
        path: "/api/v1/auth/account",
        decode: (value) => value,
      }),
  );
  await compare(
    "auth.logout",
    () => auth.logout(),
    () => authSession.logout(),
  );
  await compare(
    "orders.list",
    () =>
      order.getMyRestaurantOrders({
        page: 1,
        size: 20,
        filter: "orderStatus~'PENDING'",
      }),
    () =>
      api.orders.list({ page: 1, size: 20, filter: "orderStatus~'PENDING'" }),
  );
  await compare(
    "orders.detail",
    () => order.getOrderById(1),
    () => api.orders.detail(1),
  );
  await compare(
    "orders.accept",
    () => order.acceptOrder(1),
    () => api.orders.accept(1),
  );
  await compare(
    "orders.ready",
    () => order.markOrderAsReady(1),
    () => api.orders.ready(1),
  );
  await compare(
    "orders.reject.body",
    () => order.rejectOrderByRestaurant(1, "Hết món & trễ?"),
    () => api.orders.reject(1, "Hết món & trễ?"),
  );
  await compare(
    "store.read",
    () => store.getMyRestaurant(),
    () => api.restaurant.getMine(),
  );
  await compare(
    "store.update",
    () =>
      store.updateMyRestaurant({ name: "Quán", contactPhone: "0900000000" }),
    () =>
      api.restaurant.updateMine({ name: "Quán", contactPhone: "0900000000" }),
  );
  await compare(
    "store.status",
    () => status.getMyRestaurantStatus(),
    () => api.restaurant.status(),
  );
  await compare(
    "store.open",
    () => status.openMyRestaurant(),
    () => api.restaurant.setOpen(true),
  );
  await compare(
    "store.close",
    () => status.closeMyRestaurant(),
    () => api.restaurant.setOpen(false),
  );
  await compare(
    "menu.mine",
    () => store.getMyMenu(),
    () => api.menu.mine(),
  );
  await compare(
    "menu.dishes",
    () => dish.getDishesByRestaurantId(1),
    () => api.menu.dishes(1),
  );
  await compare(
    "menu.dish",
    () => dish.getDishById(1),
    () => api.menu.dish(1),
  );
  await compare(
    "category.create.id0",
    () => category.createCategory({ name: "Món", displayOrder: 0 }, 1),
    () => api.menu.createCategory(1, { name: "Món", displayOrder: 0 }),
  );
  await compare(
    "category.update",
    () =>
      category.updateCategory({ id: "11", name: "Món", displayOrder: 0 }, 1),
    () => api.menu.updateCategory(1, 11, { name: "Món", displayOrder: 0 }),
  );
  await compare(
    "category.delete",
    () => category.deleteCategory(11),
    () => api.menu.deleteCategory(11),
  );
  const shared = { name: "Món", description: "", price: 0, imageUrl: "" };
  const webDish = {
    ...shared,
    restaurantId: "1",
    menuCategoryId: "11",
    availableQuantity: 0,
    optionGroups: [
      {
        id: "new-group",
        title: "Nhóm",
        minSelect: 0,
        maxSelect: 1,
        options: [{ id: "new-option", name: "Thêm", price: 0 }],
      },
    ],
  };
  const mobileDish = {
    ...shared,
    restaurant: { id: 1 },
    category: { id: 11 },
    availabilityQuantity: 0,
    menuOptionGroups: [
      {
        id: null,
        groupName: "Nhóm",
        minChoices: 0,
        maxChoices: 1,
        menuOptions: [
          { id: null, name: "Thêm", priceAdjustment: 0, isAvailable: true },
        ],
      },
    ],
  };
  await compare(
    "dish.create.mapper",
    () => dish.createDish(webDish),
    () => api.menu.createDish(mobileDish),
  );
  await compare(
    "dish.update.mapper",
    () => dish.updateDish({ ...webDish, id: "101" }),
    () =>
      api.menu.updateDish({
        ...mobileDish,
        id: 101,
        restaurantId: 1,
        categoryId: 11,
      }),
  );
  await compare(
    "dish.delete",
    () => dish.deleteDish(101),
    () => api.menu.deleteDish(101),
  );
  await compare(
    "reviews.owner",
    () => review.getMyRestaurantReviews(),
    () => api.reviews.mine(),
  );
  await compare(
    "reviews.detail",
    () => review.getReviewById(1),
    () => api.reviews.detail(1),
  );
  await compare(
    "reviews.reply",
    () => review.replyToReview(1, "Cảm ơn"),
    () => api.reviews.reply(1, "Cảm ơn"),
  );
  for (const [key, method] of [
    ["full", "getFullReport"],
    ["revenue", "getRevenueReport"],
    ["orders", "getOrdersReport"],
  ] as const)
    await compare(
      `reports.${key}`,
      () => report[method](period.startDate, period.endDate),
      () => api.reports[key](period),
    );
  await compare(
    "reports.menu.noDates",
    () => report.getMenuAnalytics(),
    () => api.reports.menu(),
  );
  await compare(
    "reports.reviews.noDates",
    () => report.getReviewSummary(),
    () => api.reviews.summary(),
  );
  await compare(
    "wallet.mine",
    () => wallet.getMyWallet(),
    () => api.wallet.mine(),
  );
  await compare(
    "wallet.ledger",
    () =>
      wallet.getMyWalletTransactions({
        page: 1,
        size: 20,
        sort: "createdAt,desc",
        filter: "status:'SUCCESS'",
      }),
    () =>
      api.wallet.transactions({
        page: 1,
        size: 20,
        sort: "createdAt,desc",
        filter: "status:'SUCCESS'",
      }),
  );
  await compare(
    "wallet.search.filter",
    () =>
      wallet.getMyWalletTransactions({
        page: 1,
        size: 20,
        sort: "createdAt,desc",
        filter: "status:'SUCCESS' and (id ~ '7' or description ~ '*coffee*')",
      }),
    () =>
      api.wallet.transactions({
        filter: "status:'SUCCESS'",
        transactionId: 7,
        search: "coffee",
      }),
  );
  console.log(`Compared web source ${revision}; no network requests executed.`);
}
main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
