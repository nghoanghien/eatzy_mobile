import type { Decoder } from "./contracts";
import { invalidResponse, isRecord } from "./errors";
import { positiveId } from "./decoders";

export type InboxItem = {
  id: number;
  notification: {
    notificationId: number;
    type: string;
    message: string;
    timestamp: string;
    destination: string;
    orderId?: number;
    orderStatus?: string;
    title?: string;
    severity?: string;
    data?: unknown;
  };
  createdAt: string;
  readAt: string | null;
};
export type InboxPage = {
  items: InboxItem[];
  nextBeforeId: number | null;
  hasMore: boolean;
};
const iso = (value: unknown): value is string =>
  typeof value === "string" && Number.isFinite(Date.parse(value));
export const decodeInboxItem: Decoder<InboxItem> = (value) => {
  if (
    !isRecord(value) ||
    !positiveId(value.id) ||
    !isRecord(value.notification) ||
    value.notification.notificationId !== value.id ||
    !iso(value.createdAt) ||
    !(value.readAt === null || iso(value.readAt))
  )
    invalidResponse();
  const n = value.notification;
  if (
    !["type", "message", "destination"].every(
      (key) => typeof n[key] === "string",
    ) ||
    !iso(n.timestamp) ||
    !(n.orderId === undefined || positiveId(n.orderId)) ||
    !["title", "severity", "orderStatus"].every(
      (key) => n[key] === undefined || typeof n[key] === "string",
    )
  )
    invalidResponse();
  return value as InboxItem;
};
export const decodeInboxPage: Decoder<InboxPage> = (value) => {
  if (
    !isRecord(value) ||
    !Array.isArray(value.items) ||
    value.items.length > 100 ||
    typeof value.hasMore !== "boolean" ||
    !(value.nextBeforeId === null || positiveId(value.nextBeforeId))
  )
    invalidResponse();
  const items = value.items.map(decodeInboxItem);
  if (
    items.some((item, index) => index > 0 && item.id >= items[index - 1]!.id) ||
    (value.hasMore &&
      (!items.length || value.nextBeforeId !== items[items.length - 1]!.id)) ||
    (!value.hasMore && value.nextBeforeId !== null)
  )
    invalidResponse();
  return { items, hasMore: value.hasMore, nextBeforeId: value.nextBeforeId };
};

export function flattenInbox(pages: InboxPage[]): InboxItem[] {
  const items = new Map<number, InboxItem>();
  // First (newest) page wins if a refetch overlaps an older cursor page.
  for (const page of pages)
    for (const item of page.items)
      if (!items.has(item.notification.notificationId))
        items.set(item.notification.notificationId, item);
  return [...items.values()].sort((a, b) => b.id - a.id);
}
