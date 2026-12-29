import { useEffect, useRef } from "react";
import { AppState } from "react-native";
import { create } from "zustand";
import { chatApi } from "@repo/api";
import { useSocket, type ChatMessageNotification } from "@repo/socket";
import { useAuthStore } from "@repo/store";
import type { OrderResponse } from "@repo/types";
import { chatHost, hasChat } from "./host";

interface Last {
  text: string;
  time: string;
}

interface ChatFeedState {
  /** The conversation on screen. */
  activeOrderId: number | null;
  unread: Record<number, number>;
  last: Record<number, Last>;
}

export const useChatFeedStore = create<ChatFeedState>()(() => ({ activeOrderId: null, unread: {}, last: {} }));

const timeOf = (timestamp?: string) =>
  (timestamp ? new Date(timestamp) : new Date()).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

const setUnread = (orderId: number, count: (now: number) => number) =>
  useChatFeedStore.setState(({ unread }) => ({ unread: { ...unread, [orderId]: count(unread[orderId] ?? 0) } }));

export const noteLastMessage = (orderId: number, text: string, timestamp?: string) =>
  useChatFeedStore.setState(({ last }) => ({ last: { ...last, [orderId]: { text, time: timeOf(timestamp) } } }));

/** Everything in the chat of this order has been seen. */
export function markChatAsRead(orderId: number) {
  const userId = useAuthStore.getState().user?.id;
  setUnread(orderId, () => 0);
  // It counts again on the next visit when this fails
  if (userId) chatApi.markAsRead(orderId, userId).catch(() => {});
}

export const setActiveChat = (orderId: number | null) => useChatFeedStore.setState({ activeOrderId: orderId });

/** Whether this conversation is the page that is open, also behind the lock screen. */
export const isChatOpen = (orderId: number) => useChatFeedStore.getState().activeOrderId === orderId;

/**
 * Follows the chats of all active orders, for the counts on the buttons and the last lines in the list. Mounted once;
 * everything on screen reads the result. `onMessage` gets what comes in while its conversation is not on screen.
 */
export function useChatFeed(
  orders: OrderResponse[],
  onMessage?: (message: ChatMessageNotification, order: OrderResponse | undefined) => void,
) {
  const { connected, subscribe } = useSocket();
  const userId = useAuthStore((s) => s.user?.id);
  const latest = useRef({ orders, onMessage });
  latest.current = { orders, onMessage };
  const ids = orders
    .filter(hasChat)
    .map((order) => order.id)
    .join(",");

  useEffect(() => {
    const orderIds = ids ? ids.split(",").map(Number) : [];
    const keep = <T>(values: Record<number, T>) =>
      Object.fromEntries(orderIds.filter((id) => id in values).map((id) => [id, values[id]])) as Record<number, T>;
    useChatFeedStore.setState(({ unread, last }) => ({ unread: keep(unread), last: keep(last) }));
    if (!userId) return;

    let isCurrent = true;
    orderIds.forEach((id) => {
      chatApi
        .getUnreadCount(id, userId)
        .then(({ data }) => {
          const isOpen = isChatOpen(id);
          if (isCurrent && typeof data === "number") setUnread(id, () => (isOpen ? 0 : data));
        })
        .catch(() => {});
      chatApi
        .getOrderChatHistory(id)
        .then(({ data }) => {
          const message = data?.[data.length - 1];
          if (isCurrent && message) noteLastMessage(id, message.message, message.timestamp);
        })
        .catch(() => {});
    });
    return () => {
      isCurrent = false;
    };
  }, [ids, userId, connected]);

  useEffect(() => {
    if (!connected || !ids) return;
    const releases = ids.split(",").map((value) => {
      const id = Number(value);
      return subscribe<ChatMessageNotification>(`/user/queue/chat/order/${id}`, (message) => {
        if (!message?.message) return;
        noteLastMessage(id, message.message, message.timestamp);
        if (message.senderType === chatHost().role) return;
        const isOpen = isChatOpen(id);
        if (isOpen && AppState.currentState === "active") return;
        // An open conversation counts for itself what comes in behind the lock screen
        if (!isOpen) setUnread(id, (now) => now + 1);
        latest.current.onMessage?.(
          message,
          latest.current.orders.find((order) => order.id === id),
        );
      });
    });
    return () => releases.forEach((release) => release());
  }, [connected, ids, subscribe]);
}

/** Unread messages in the chat of one order. */
export const useOrderChatCount = (orderId?: number) =>
  useChatFeedStore((s) => (orderId ? (s.unread[orderId] ?? 0) : 0));

/** Unread messages in all chats. */
export const useUnreadMessageCount = () =>
  useChatFeedStore((s) => Object.values(s.unread).reduce((sum, count) => sum + count, 0));
