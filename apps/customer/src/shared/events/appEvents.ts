/**
 * Tiny typed event bus. Replaces the web's `window.dispatchEvent(new CustomEvent(...))`
 * cross-component signalling, which has no equivalent on React Native.
 */
export interface AppEventMap {
  messagesMarkedAsRead: { orderId: number };
  messageSent: { orderId: number; text: string; timestamp: string };
}

type Handler<K extends keyof AppEventMap> = (detail: AppEventMap[K]) => void;

const listeners = new Map<keyof AppEventMap, Set<Handler<never>>>();

export const appEvents = {
  emit<K extends keyof AppEventMap>(event: K, detail: AppEventMap[K]): void {
    listeners.get(event)?.forEach((handler) => (handler as Handler<K>)(detail));
  },
  on<K extends keyof AppEventMap>(event: K, handler: Handler<K>): () => void {
    const set = listeners.get(event) ?? new Set();
    set.add(handler as Handler<never>);
    listeners.set(event, set);
    return () => {
      set.delete(handler as Handler<never>);
    };
  },
};
