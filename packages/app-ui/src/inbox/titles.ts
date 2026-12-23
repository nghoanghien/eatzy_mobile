import type { InboxItem } from "@repo/types/restaurant-contract/notifications";

const TITLES: Record<string, string> = {
  NEW_ORDER: "New order",
  ORDER_UPDATE: "Order update",
  ORDER_ASSIGNED: "Driver assigned",
  SYSTEM: "From Eatzy",
};
export const titleOf = ({ title, type }: InboxItem["notification"]) => title || TITLES[type] || "Notification";
