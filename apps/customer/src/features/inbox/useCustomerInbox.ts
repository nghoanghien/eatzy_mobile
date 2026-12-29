import { useMemo } from "react";
import { useInbox } from "@repo/app-ui/inbox";
import { noticesOf } from "./notices";

export function useCustomerInbox() {
  const inbox = useInbox();
  const items = useMemo(() => noticesOf(inbox.items), [inbox.items]);
  return { ...inbox, items, unread: items.filter(({ readAt }) => readAt === null).length };
}
