import type { RestaurantOrderDto } from "@repo/types/restaurant-contract/contracts";
import { SAMPLE_DISHES } from "./sample";

const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
/** How long the store has been working already. */
const PAST_DAYS = 120;
/** From one new order to the next, unless so many are waiting already. */
const FIRST_ORDER = 25 * SECOND;
const NEXT_ORDER = 75 * SECOND;
const MOST_WAITING = 4;
/** What the drivers take: to answer, to come once the food is ready, to get there, to hand it over. */
const DRIVER = { found: 12 * SECOND, pickedUp: 15 * SECOND, arrived: 40 * SECOND, delivered: 20 * SECOND };

const GUESTS = ["Nguyễn Thu Hà", "Trần Quốc Bảo", "Lê Minh Anh", "Phạm Gia Huy", "Võ Ngọc Trâm", "Đặng Hoàng Long"];
const STREETS = ["12 Lê Lợi", "85 Nguyễn Huệ", "27 Pasteur", "140 Nam Kỳ Khởi Nghĩa", "9 Tôn Thất Đạm"];
const DRIVERS = ["Lê Hoàng Phúc", "Trần Văn Bình", "Ngô Đức Tài"];
const NOTES = ["Không lấy muỗng nhựa", "", "Ít cay giúp mình", "", "Gọi trước khi giao"];
const ACTIVE = ["PENDING", "PREPARING", "DRIVER_ASSIGNED", "READY", "PICKED_UP", "ARRIVED"];
/** What there is to do when the app opens, with the minutes since it was ordered. */
const FIRST: [status: string, minutes: number][] = [
  ["PENDING", 1],
  ["PENDING", 3],
  ["PREPARING", 8],
  ["PREPARING", 11],
  ["READY", 17],
];

const at = <T>(list: readonly T[], n: number) => list[n % list.length]!;

/** Guests that order and drivers that come, so that the kitchen of the sample data has something to do. */
export class Traffic {
  private count = 0;
  private nextOrder: number;
  /** Since when each order is as it is now. */
  private since = new Map<number, { status: string; time: number }>();

  constructor(
    private orders: RestaurantOrderDto[],
    private restaurantId: number,
    private now: () => number,
    private tell: (id: number) => void,
  ) {
    for (const order of this.mine()) {
      if (!ACTIVE.includes(order.orderStatus)) continue;
      order.orderStatus = "DELIVERED";
      order.paymentStatus = "PAID";
    }
    for (const [status, minutes] of FIRST) this.add(status, now() - minutes * MINUTE);
    for (let day = 1; day <= PAST_DAYS; day++)
      for (let n = 0; n < 1 + (day % 3); n++) this.addPast(now() - day * DAY - n * 3 * HOUR);
    this.nextOrder = now() + FIRST_ORDER;
  }

  /** One that was delivered and paid long ago, for the reports. */
  private addPast(time: number) {
    const id = this.add("DELIVERED", time);
    const order = this.orders.find((one) => one.id === id)!;
    order.paymentStatus = "PAID";
    order.deliveredAt = new Date(time + 35 * MINUTE).toISOString();
    order.driver = { id: 301 + (id % DRIVERS.length), name: at(DRIVERS, id) };
  }

  private mine() {
    return this.orders.filter((order) => order.restaurant.id === this.restaurantId);
  }

  private add(orderStatus: string, time: number): number {
    const n = this.count++;
    const template = this.mine()[0]!;
    const id = Math.max(2000, ...this.orders.map((order) => order.id)) + 1;
    const orderItems = Array.from({ length: 1 + (n % 3) }, (_, i) => {
      const dish = at(SAMPLE_DISHES.slice(2), n * 2 + i);
      return {
        id: id * 10 + i,
        dish: { id: this.restaurantId * 100 + dish.at, name: dish.name, price: dish.price },
        quantity: 1 + ((n + i) % 2),
        priceAtPurchase: dish.price,
        orderItemOptions: [],
      };
    });
    const subtotal = orderItems.reduce((sum, item) => sum + item.priceAtPurchase * item.quantity, 0);
    const isPaid = n % 2 === 1;
    this.orders.push({
      ...template,
      id,
      customer: { id: 300 + (n % GUESTS.length), name: at(GUESTS, n) },
      orderStatus,
      specialInstructions: at(NOTES, n),
      deliveryAddress: `${at(STREETS, n)}, Quận 1, TP. Hồ Chí Minh`,
      deliveryLatitude: 10.7725 + (n % 5) * 0.002,
      deliveryLongitude: 106.698 - (n % 4) * 0.002,
      distance: 1.2 + (n % 5) * 0.6,
      subtotal,
      totalAmount: subtotal + template.deliveryFee,
      restaurantCommissionAmount: subtotal * 0.2,
      restaurantNetEarning: subtotal * 0.8,
      paymentMethod: isPaid ? "WALLET" : "COD",
      paymentStatus: isPaid ? "PAID" : "PENDING",
      createdAt: new Date(time).toISOString(),
      deliveredAt: undefined,
      cancellationReason: undefined,
      driver: undefined,
      orderItems,
    });
    return id;
  }

  /** What happened since the last time. */
  tick() {
    const now = this.now();
    const active = this.mine().filter((order) => ACTIVE.includes(order.orderStatus));
    for (const order of active) {
      const { orderStatus: status, id } = order;
      if (this.since.get(id)?.status !== status) this.since.set(id, { status, time: now });
      const passed = now - this.since.get(id)!.time;
      const move = (to: string) => {
        order.orderStatus = to;
        this.tell(id);
      };
      if (["PREPARING", "READY"].includes(status) && !order.driver) {
        if (passed < DRIVER.found) continue;
        order.driver = { id: 301 + (id % DRIVERS.length), name: at(DRIVERS, id) };
        this.since.set(id, { status, time: now });
        this.tell(id);
      } else if (status === "READY" && passed >= DRIVER.pickedUp) move("PICKED_UP");
      else if (status === "PICKED_UP" && passed >= DRIVER.arrived) move("ARRIVED");
      else if (status === "ARRIVED" && passed >= DRIVER.delivered) {
        order.paymentStatus = "PAID";
        order.deliveredAt = new Date(now).toISOString();
        move("DELIVERED");
      }
    }
    if (now < this.nextOrder) return;
    this.nextOrder = now + NEXT_ORDER;
    if (active.filter((order) => order.orderStatus === "PENDING").length < MOST_WAITING)
      this.tell(this.add("PENDING", now));
  }
}
