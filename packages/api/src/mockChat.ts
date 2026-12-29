import { mockDb } from "@repo/mock";
import type { ChatMessageDTO } from "@repo/types";

type Role = "CUSTOMER" | "DRIVER";
type Listener = (data: unknown) => void;
type Later = (run: () => void, ms: number) => void;

/** From what was said to the other one writing back, and what that takes. */
const THINKING_MS = 900;
const WRITING_MS = 2200;

const PEOPLE = {
  DRIVER: { id: 3, name: "Lê Hoàng Phúc" },
  CUSTOMER: { id: 1, name: "Nguyễn Văn Nam" },
};
const HELLO = {
  DRIVER: "Hi, I have your order and I am on my way to the store!",
  CUSTOMER: "Hi, I am waiting in the lobby. Call me when you are here!",
};
const REPLIES = {
  DRIVER: [
    "Got it, thank you!",
    "I am on my way, about 10 minutes to go.",
    "Sure, I will call when I arrive.",
    "The traffic is heavy, please wait a little.",
  ],
  CUSTOMER: ["Okay!", "Please leave it at the front desk.", "Thank you so much!", "I am coming down now."],
};

/** The chats of the sample data, with somebody at the other end. `role` is the one of the app. */
export function createSampleChat(role: Role, later: Later = (run, ms) => void setTimeout(run, ms)) {
  const partner: Role = role === "CUSTOMER" ? "DRIVER" : "CUSTOMER";
  const chats = new Map<number, ChatMessageDTO[]>();
  const unread = new Map<number, number>();
  const listeners = new Map<string, Set<Listener>>();
  let answers = 0;

  const historyOf = (orderId: number) => {
    let messages = chats.get(orderId);
    if (!messages) {
      messages = role === "CUSTOMER" ? [...mockDb.getOrderChatHistory(orderId)] : [];
      chats.set(orderId, messages);
      unread.set(orderId, role === "CUSTOMER" ? mockDb.getChatUnreadCount(orderId) : 0);
    }
    return messages;
  };
  const emit = (destination: string, data: unknown) =>
    listeners.get(destination)?.forEach((listener) => listener(data));
  const add = (orderId: number, sender: Role, message: string) => {
    const { id: senderId, name: senderName } = PEOPLE[sender];
    const said: ChatMessageDTO = {
      orderId,
      senderId,
      senderName,
      senderType: sender,
      message,
      timestamp: new Date().toISOString(),
      messageType: "TEXT",
    };
    historyOf(orderId).push(said);
    emit(`/user/queue/chat/order/${orderId}`, { type: "CHAT_MESSAGE", recipientEmail: "", ...said });
  };

  /** The other one says something. */
  const receive = (orderId: number, message: string) => {
    historyOf(orderId);
    unread.set(orderId, (unread.get(orderId) ?? 0) + 1);
    add(orderId, partner, message);
  };

  return {
    history: historyOf,
    unread: (orderId: number) => (historyOf(orderId), unread.get(orderId) ?? 0),
    read: (orderId: number) => void unread.set(orderId, 0),
    /** The first words, once a driver has the order. */
    greet: (orderId: number) => receive(orderId, HELLO[partner]),
    subscribe(destination: string, listener: Listener) {
      const all = listeners.get(destination) ?? new Set();
      listeners.set(destination, all.add(listener));
      return () => void all.delete(listener);
    },
    publish(destination: string, body: unknown) {
      const orderId = Number(/^\/app\/chat\/(\d+)$/.exec(destination)?.[1]);
      const { message } = (body ?? {}) as { message?: string };
      if (!orderId || !message) return true;
      add(orderId, role, message);
      const typing = (text: string) =>
        emit(`/user/queue/chat/order/${orderId}/typing`, { senderType: partner, message: text });
      later(() => typing("TYPING"), THINKING_MS);
      later(() => {
        typing("STOPPED");
        receive(orderId, REPLIES[partner][answers++ % REPLIES[partner].length]!);
      }, THINKING_MS + WRITING_MS);
      return true;
    },
  };
}
export type SampleChat = ReturnType<typeof createSampleChat>;
