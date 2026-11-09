import type { ReactNode } from "react";

export type ToastType = "success" | "error" | "warning" | "info" | "default" | "loading";
export type ToastVariant = "island" | "full-width-sticky";
/** Extra colour themes that go beyond the status types (e.g. the rose "added to favourites"). */
export type ToastTheme = ToastType | "rose";
export type ToastIconName = "heart" | "cart" | "message" | "store" | "receipt" | "user";

/** Rich bodies of the web app (`actionType` of its `sileo.*` calls). */
export type ToastActionType =
  | "favorite_add"
  | "favorite_remove"
  | "favorite_error"
  | "review_validation"
  | "review_restaurant_success"
  | "review_restaurant_error"
  | "review_driver_success"
  | "review_driver_error"
  | "cart_add"
  | "order_place"
  | "order_cancel"
  | "new_message"
  | "store_closed"
  | "profile_update_success"
  | "profile_update_error"
  | "error";

export interface ToastAction {
  label: string;
  onClick: () => void;
}

export interface ToastItem {
  id: string;
  type: ToastType;
  theme?: ToastTheme;
  actionType?: ToastActionType;
  /** Title used inside the body when the pill shows a fixed one. */
  bodyTitle?: string;
  icon?: ToastIconName;
  title: string;
  description?: string;
  duration?: number;
  action?: ToastAction;
  dismissible?: boolean;
  /** Title and description on a single line ("Title: description"). */
  inline?: boolean;
  sticky?: boolean;
  variant?: ToastVariant;
  /** Image shown in place of the icon badge (dish photo, driver avatar...). */
  avatarUrl?: string;
  /** Small pills under the description (chosen dish options). */
  chips?: string[];
  /** Custom node rendered under the description. */
  extra?: ReactNode;
  createdAt: number;
}

export type ToastOptions = Partial<Omit<ToastItem, "createdAt" | "title">> & { title?: string };

type Listener = (toasts: ToastItem[]) => void;

/** Like the web, a new toast takes the place of the previous one. Sticky banners are never evicted. */
const MAX_FLOATING = 1;
/** They share one id, so that the island on screen folds and opens again with the new content. */
const ISLAND_ID = "island";

class ToastStore {
  private toasts: ToastItem[] = [];
  private listeners = new Set<Listener>();
  private counter = 0;

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    listener([...this.toasts]);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emit() {
    const snapshot = [...this.toasts];
    this.listeners.forEach((l) => l(snapshot));
  }

  add(item: Omit<ToastItem, "id" | "createdAt"> & { id?: string }): string {
    const id = item.id ?? (item.sticky ? `toast-${Date.now()}-${++this.counter}` : ISLAND_ID);
    const next: ToastItem = { ...item, id, dismissible: item.dismissible !== false, createdAt: Date.now() };

    const existing = this.toasts.findIndex((t) => t.id === id);
    if (existing >= 0) {
      this.toasts[existing] = next;
    } else {
      const sticky = this.toasts.filter((t) => t.sticky);
      const floating = this.toasts.filter((t) => !t.sticky);
      this.toasts = next.sticky
        ? [next, ...sticky, ...floating]
        : [...sticky, next, ...floating.slice(0, MAX_FLOATING - 1)];
    }
    this.emit();
    return id;
  }

  update(id: string, updates: Partial<ToastItem>) {
    const i = this.toasts.findIndex((t) => t.id === id);
    if (i < 0) return;
    this.toasts[i] = { ...this.toasts[i], ...updates };
    this.emit();
  }

  dismiss(id?: string) {
    this.toasts = id ? this.toasts.filter((t) => t.id !== id) : [];
    this.emit();
  }
}

export const toastStore = new ToastStore();

type Input = string | ToastOptions;

function normalise(input: Input, description?: string | ToastOptions, extra?: ToastOptions) {
  const base: ToastOptions = typeof input === "string" ? { title: input } : { ...input };
  const merged: ToastOptions = {
    ...base,
    ...(typeof description === "string" ? { description } : (description ?? {})),
    ...(extra ?? {}),
  };
  return { ...merged, title: merged.title ?? "" };
}

const make =
  (type: ToastType, defaultDuration: number) =>
  (input: Input, description?: string | ToastOptions, extra?: ToastOptions): string => {
    const o = normalise(input, description, extra);
    return toastStore.add({ ...o, type, title: o.title, duration: o.duration ?? defaultDuration });
  };

/** Imperative API (mirrors the StructPaper `toast` object). */
export const toast = {
  success: make("success", 6000),
  error: make("error", 6000),
  warning: make("warning", 6000),
  info: make("info", 6000),
  default: make("default", 6000),
  loading: make("loading", Infinity),
  /** Full-width banner pinned under the status bar until dismissed. */
  sticky: (input: Input, description?: string | ToastOptions, extra?: ToastOptions): string => {
    const o = normalise(input, description, extra);
    return toastStore.add({
      ...o,
      type: o.type ?? "info",
      title: o.title,
      duration: o.duration ?? Infinity,
      sticky: true,
      variant: o.variant ?? "full-width-sticky",
    });
  },
  promise: async <T,>(
    promise: Promise<T> | (() => Promise<T>),
    messages: {
      loading: string;
      success: string | ((d: T) => string | ToastOptions);
      error: string | ((e: unknown) => string | ToastOptions);
    }
  ): Promise<T> => {
    const id = ISLAND_ID;
    toastStore.add({ id, type: "loading", title: messages.loading, duration: Infinity, dismissible: false });
    try {
      const data = await (typeof promise === "function" ? promise() : promise);
      const result = typeof messages.success === "function" ? messages.success(data) : messages.success;
      toastStore.update(id, { type: "success", duration: 6000, dismissible: true, createdAt: Date.now(), ...normalise(result) });
      return data;
    } catch (err) {
      const result = typeof messages.error === "function" ? messages.error(err) : messages.error;
      toastStore.update(id, { type: "error", duration: 6000, dismissible: true, createdAt: Date.now(), ...normalise(result) });
      throw err;
    }
  },
  dismiss: (id?: string) => toastStore.dismiss(id),
  clear: () => toastStore.dismiss(),
};
