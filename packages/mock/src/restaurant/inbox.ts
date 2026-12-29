import type { ParsedQuery } from "./query";
import type {
  InboxItem,
  InboxPage,
} from "@repo/types/restaurant-contract/notifications";
import { RestaurantApiError } from "@repo/types/restaurant-contract/errors";

const retention = 30 * 86400000;
export class MockInbox {
  private items: { userId: number; item: InboxItem }[] = [];
  private sequence = 10000;
  constructor(private readonly now: () => number) {
    for (const userId of [101, 102])
      for (let index = 0; index < (userId === 101 ? 55 : 3); index++)
        this.add(userId, {
          type: "SYSTEM",
          message: `Sample notification ${index + 1}`,
          destination: "/user/queue/system",
        });
  }
  add(
    userId: number,
    payload: Omit<InboxItem["notification"], "notificationId" | "timestamp">,
    timestamp = this.now(),
  ): InboxItem {
    const id = ++this.sequence;
    const createdAt = new Date(timestamp).toISOString();
    const item: InboxItem = {
      id,
      notification: { ...payload, notificationId: id, timestamp: createdAt },
      createdAt,
      readAt: null,
    };
    this.items.push({ userId, item });
    return JSON.parse(JSON.stringify(item));
  }
  private current(userId: number) {
    return this.items.filter(
      (row) =>
        row.userId === userId &&
        Date.parse(row.item.createdAt) >= this.now() - retention,
    );
  }
  list(userId: number, query: ParsedQuery): InboxPage {
    if (
      Object.entries(query).some(
        ([key, value]) =>
          !["size", "beforeId"].includes(key) || typeof value !== "string",
      )
    )
      throw new RestaurantApiError("The inbox parameters are not valid.", 400);
    const integer = (key: string, fallback?: number) => {
      const raw = query[key];
      if (raw === undefined) return fallback;
      const value = Number(raw);
      if (
        typeof raw !== "string" ||
        !/^[1-9]\d*$/.test(raw) ||
        !Number.isSafeInteger(value)
      )
        throw new RestaurantApiError("The cursor or the size is not valid.", 400);
      return value;
    };
    const size = integer("size", 50)!;
    if (size > 100) throw new RestaurantApiError("The size is at most 100.", 400);
    const before = integer("beforeId");
    const result = this.current(userId)
      .map((row) => row.item)
      .filter((item) => before === undefined || item.id < before)
      .sort((a, b) => b.id - a.id);
    const items = result.slice(0, size);
    const hasMore = result.length > size;
    return {
      items: JSON.parse(JSON.stringify(items)),
      hasMore,
      nextBeforeId: hasMore ? items[items.length - 1]!.id : null,
    };
  }
  read(userId: number, id?: number): void {
    const at = new Date(this.now()).toISOString();
    for (const row of this.current(userId))
      if ((id === undefined || row.item.id === id) && row.item.readAt === null)
        row.item.readAt = at;
  }
}
