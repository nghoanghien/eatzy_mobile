import { mockDb } from "@repo/mock";
import type {
  BankTransferPayment,
  CreateOrderRequest,
  OrderDriver,
  OrderResponse,
  WalletTransactionResponse,
} from "@repo/types";
import type { InboxItem } from "@repo/types/restaurant-contract/notifications";
import { answer, pageOf, refuse, type Data, type Params } from "./mockTools";
import { PAY_WITHIN_MS, TRANSFER_MS, createTopUpMock, sampleTransfer } from "./topUpMock";

/** When an order gets that far, in seconds. */
const STEPS: [status: string, from: number][] = [
  ["PENDING", 0],
  ["PREPARING", 12],
  ["DRIVER_ASSIGNED", 27],
  ["READY", 42],
  ["PICKED_UP", 54],
  ["ARRIVED", 105],
  ["DELIVERED", 130],
];
const fromOf = (status: string) => STEPS.find(([name]) => name === status)![1];
/** The driver has the order by then, and says hello. */
export const GREETING_MS = (fromOf("DRIVER_ASSIGNED") + 7) * 1000;
/** What the customer is told once an order gets that far. */
const NEWS: Record<string, string> = {
  PENDING: "was sent to the store.",
  PREPARING: "is being prepared.",
  DRIVER_ASSIGNED: "has a driver.",
  PICKED_UP: "is on its way to you.",
  ARRIVED: "is at your door.",
  DELIVERED: "was delivered. Enjoy your meal!",
};
const HOUR = 3_600_000;
/** When the store hears of it: of a bank transfer only once the money is there. */
const beginOf = ({ createdAt, paymentMethod }: OrderResponse) =>
  Date.parse(createdAt) + (paymentMethod === "SEPAY" ? TRANSFER_MS : 0);
/** Nobody has taken these yet: they can be cancelled. */
const WAITING = ["PENDING", "PLACED"];
const DRIVER: OrderDriver = {
  id: 3,
  name: "Lê Hoàng Phúc",
  phoneNumber: "0923456789",
  avatarUrl: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=200&q=80",
  averageRating: "4.95",
  completedTrips: "1,240",
  vehicleLicensePlate: "59-P1 888.88",
  vehicleType: "Honda Air Blade 160",
};

/**
 * The orders of the customer, for the mock mode. One that was placed goes through all its states by itself, in about
 * two minutes. The one of the sample data that waits for the store goes on waiting.
 */
export function createCustomerMock(clock: () => number = Date.now, onPlaced?: (order: OrderResponse) => void) {
  let placed: OrderResponse[] = [];
  // Some months of meals for the report of the spending
  const start = clock();
  const older = (): OrderResponse[] => {
    const meals = mockDb.getMyCustomerOrders("orderStatus:'DELIVERED'");
    return Array.from({ length: meals.length ? 26 : 0 }, (_, i) => {
      const time = start - (16 + i * 4.3) * 24 * HOUR - (i % 5) * HOUR;
      return {
        ...meals[(i * 3) % meals.length]!,
        id: 900 - i,
        createdAt: new Date(time).toISOString(),
        deliveredAt: new Date(time + 35 * 60_000).toISOString(),
      };
    });
  };

  const now = (order: OrderResponse): OrderResponse => {
    if (order.orderStatus === "CANCELLED") return order;
    const passed = (clock() - beginOf(order)) / 1000;
    if (passed < 0) return order;
    if (order.paymentMethod === "SEPAY") order = { ...order, paymentStatus: "PAID", workflowStatus: "ACTIVE" };
    const orderStatus = STEPS.filter(([, from]) => passed >= from).at(-1)?.[0] ?? "PENDING";
    if (passed < fromOf("DRIVER_ASSIGNED")) return { ...order, orderStatus };
    // To the store first, then to the door
    const between = (from: number, to: number) => Math.min(1, Math.max(0, (passed - from) / (to - from)));
    const coming = between(fromOf("DRIVER_ASSIGNED"), fromOf("PICKED_UP"));
    const bringing = between(fromOf("PICKED_UP"), fromOf("ARRIVED"));
    const { latitude = 0, longitude = 0 } = order.restaurant;
    const isDone = orderStatus === "DELIVERED";
    return {
      ...order,
      orderStatus,
      paymentStatus: isDone ? "PAID" : order.paymentStatus,
      deliveredAt: isDone ? new Date(beginOf(order) + fromOf("DELIVERED") * 1000).toISOString() : undefined,
      driver: {
        ...DRIVER,
        latitude: latitude + (1 - coming) * 0.006 + (order.deliveryLatitude - latitude) * bringing,
        longitude: longitude - (1 - coming) * 0.005 + (order.deliveryLongitude - longitude) * bringing,
      },
    };
  };

  /** Of the sample data: the one that waits has no driver yet. */
  const plain = (order: OrderResponse): OrderResponse =>
    WAITING.includes(order.orderStatus) ? { ...order, driver: undefined } : order;

  const place = (request: CreateOrderRequest): OrderResponse => {
    const store = mockDb.getBackendRestaurantDetail(request.restaurant.id);
    const cart = mockDb.getMyCarts().find(({ restaurant }) => restaurant.id === request.restaurant.id);
    if (!cart || request.orderItems.length === 0) refuse(400, "Your cart is empty.");
    const orderItems = request.orderItems.flatMap(({ dish, quantity }, i) => {
      const item = cart!.cartItems.find((one) => one.dish.id === dish.id);
      if (!item) return [];
      return {
        id: i + 1,
        dish: { id: item.dish.id, name: item.dish.name, price: item.dish.price },
        quantity,
        priceAtPurchase: item.totalPrice / item.quantity,
        orderItemOptions: item.cartItemOptions,
      };
    });
    const subtotal = orderItems.reduce((sum, item) => sum + item.priceAtPurchase * item.quantity, 0);
    const discountAmount = request.vouchers?.length ? Math.min(20_000, subtotal) : 0;
    const isTransfer = request.paymentMethod === "SEPAY";
    const isPaid = request.paymentMethod !== "COD" && !isTransfer;
    const order: OrderResponse = {
      id: Math.max(76_000, ...placed.map(({ id }) => id)) + 1,
      customer: { id: request.customer.id, name: "Nguyễn Văn Nam", phoneNumber: "0901234567" },
      restaurant: {
        id: store.id,
        name: store.name,
        slug: store.slug,
        address: store.address,
        latitude: store.latitude,
        longitude: store.longitude,
        imageUrl: store.coverImageUrl,
        averageRating: store.averageRating,
      },
      orderStatus: "PENDING",
      workflowStatus: isTransfer ? "WAITING_PAYMENT" : "ACTIVE",
      deliveryAddress: request.deliveryAddress,
      deliveryLatitude: request.deliveryLatitude,
      deliveryLongitude: request.deliveryLongitude,
      distance: 2.4,
      specialInstructions: request.specialInstructions,
      subtotal,
      deliveryFee: request.deliveryFee,
      discountAmount,
      totalAmount: Math.max(0, subtotal + request.deliveryFee - discountAmount),
      paymentMethod: request.paymentMethod,
      paymentStatus: isPaid ? "PAID" : "PENDING",
      createdAt: new Date(clock()).toISOString(),
      orderItems,
    };
    mockDb.deleteCart(cart!.id);
    placed = [order, ...placed];
    onPlaced?.(order);
    return order;
  };

  const find = (id: number) => {
    const own = placed.find((order) => order.id === id);
    const found = own ? now(own) : mockDb.getOrderById(id);
    return found ? plain(found) : refuse(404, "The order was not found.");
  };

  const cancel = (id: number, reason?: string) => {
    if (!reason?.trim()) refuse(400, "Please choose why you are cancelling.");
    if (!WAITING.includes(find(id).orderStatus))
      refuse(400, "The store has already taken the order. It cannot be cancelled.");
    if (!placed.some((order) => order.id === id)) return plain(mockDb.customerCancelOrder(id, reason)!);
    placed = placed.map((order) =>
      order.id === id
        ? { ...order, orderStatus: "CANCELLED", paymentStatus: "REFUNDED", cancellationReason: reason }
        : order,
    );
    return find(id);
  };

  const transferOf = (id: number): BankTransferPayment => {
    const order = placed.find((one) => one.id === id && one.paymentMethod === "SEPAY");
    if (!order) return refuse(404, "The payment was not found.");
    const isWaiting = order.orderStatus !== "CANCELLED" && clock() < beginOf(order);
    return {
      orderId: id,
      status: isWaiting ? "WAITING_PAYMENT" : order.orderStatus === "CANCELLED" ? "CANCELLED" : "PAID",
      amount: order.totalAmount,
      expiresAt: new Date(Date.parse(order.createdAt) + PAY_WITHIN_MS).toISOString(),
      needsReview: false,
      transfer: isWaiting ? sampleTransfer(order.totalAmount, `EATZYDEMO${id}`) : null,
    };
  };

  /** What came into the wallet by top-ups, newest first. */
  let toppedUp: WalletTransactionResponse[] = [];
  const balance = () => {
    const { balance } = mockDb.getWalletResponse("customer");
    return toppedUp.reduce((sum, { amount }) => sum + amount, balance);
  };
  const topUps = createTopUpMock(clock, (amount, at) => {
    const time = new Date(at).toISOString();
    const row: WalletTransactionResponse = {
      id: 980_001 + toppedUp.length,
      wallet: { id: mockDb.getWalletResponse("customer").id, user: { id: 1, name: "Nguyễn Văn Nam" } },
      order: null,
      amount,
      transactionType: "DEPOSIT",
      description: "Bank transfer top-up",
      status: "SUCCESS",
      balanceAfter: balance() + amount,
      createdAt: time,
      transactionDate: time,
    };
    toppedUp = [row, ...toppedUp];
  });

  let readUntil = start - 24 * HOUR;
  /** Newest first. */
  const inbox = (): InboxItem[] => {
    const news: { at: number; title: string; message: string; orderId?: number }[] = [
      { at: start - 72 * HOUR, title: "Welcome to Eatzy", message: "Your account is ready. Have a good meal!" },
      { at: start - 26 * HOUR, title: "Free delivery", message: "This weekend, on every order from 150.000đ." },
      { at: start - 3 * HOUR, title: "Rain this evening", message: "Drivers may need a little longer than usual." },
    ];
    for (const order of placed) {
      const from = order.orderStatus === "CANCELLED" ? Date.parse(order.createdAt) : beginOf(order);
      if (order.orderStatus === "CANCELLED")
        news.push({
          at: from,
          title: "Order cancelled",
          message: `Order #${order.id} was cancelled.`,
          orderId: order.id,
        });
      else
        for (const [status, seconds] of STEPS)
          if (NEWS[status] && from + seconds * 1000 <= clock())
            news.push({
              at: from + seconds * 1000,
              title: "Order update",
              message: `Order #${order.id} ${NEWS[status]}`,
              orderId: order.id,
            });
    }
    return news
      .sort((a, b) => a.at - b.at)
      .map(({ at, title, message, orderId }, i) => {
        const timestamp = new Date(at).toISOString();
        const type = orderId ? "ORDER_UPDATE" : "SYSTEM";
        return {
          id: i + 1,
          notification: {
            notificationId: i + 1,
            type,
            title,
            message,
            timestamp,
            destination: "/user/queue/orders",
            orderId,
          },
          createdAt: timestamp,
          readAt: at <= readUntil ? timestamp : null,
        };
      })
      .reverse();
  };

  /** `undefined` when it is not about an order of the customer. */
  return (url: string, method: string, data: Data = {}, params: Params & { reason?: string } = {}): unknown => {
    const route = (url.split("?")[0] ?? "").replace(/^.*\/api\/v1/, "");
    if (route === "/notifications") return answer({ items: inbox(), nextBeforeId: null, hasMore: false });
    if (/^\/notifications\/(read-all|\d+\/read)$/.test(route)) {
      readUntil = clock();
      return answer(null);
    }
    const topUp = topUps.serve(route, method, data);
    if (topUp !== undefined) return topUp;
    if (route === "/wallets/my-wallet") {
      topUps.settle();
      return answer({ ...mockDb.getWalletResponse("customer"), balance: balance() });
    }
    if (route === "/wallet-transactions/my-transactions") {
      topUps.settle();
      const { meta, result } = mockDb.getWalletTransactionsResponse("customer", params);
      const isFirst = (Number(params.page) || 1) === 1;
      return answer({
        meta: { ...meta, total: meta.total + toppedUp.length },
        result: isFirst ? [...toppedUp, ...result] : result,
      });
    }
    const [, paid] = /^\/payment\/sepay\/orders\/(\d+)$/.exec(route) ?? [];
    if (paid) return answer(transferOf(Number(paid)));
    if (route === "/orders/my-customer") {
      const filter = params.filter ?? "";
      // Between two days: the sample data itself does not know of these
      if (filter.includes("createdAt")) {
        const all = [...placed.map(now), ...mockDb.getMyCustomerOrders(), ...older()];
        return pageOf(all, params);
      }
      const own = placed.map(now).filter((order) => !filter || filter.includes(`'${order.orderStatus}'`));
      const result = [...own, ...mockDb.getMyCustomerOrders(filter).map(plain)];
      return answer({ meta: { page: 1, pageSize: result.length, pages: 1, total: result.length }, result });
    }
    if (route === "/orders" && method === "POST") return answer(place(data as CreateOrderRequest));
    const [, id, action] = /^\/orders\/(\d+)(\/customer\/cancel)?$/.exec(route) ?? [];
    if (!id) return undefined;
    return answer(action ? cancel(Number(id), params.reason) : find(Number(id)));
  };
}
