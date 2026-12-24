import type { ReactNode } from "react";

export type ToastType = "success" | "error" | "warning" | "info" | "default" | "loading";
export type ToastVariant = "island" | "full-width-sticky";
/** Extra colour themes that go beyond the status types (e.g. the rose "added to favourites"). */
export type ToastTheme = ToastType | "rose";
export type ToastIconName = "heart" | "cart" | "message" | "store" | "receipt" | "user";

export interface ToastAction {
  label: string;
  onClick: () => void;
}

export interface ToastItem {
  id: string;
  type: ToastType;
  theme?: ToastTheme;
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

/** Same capacity rule as the StructPaper store: latest 3 floating toasts, sticky banners are never evicted. */
const MAX_FLOATING = 3;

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
    const id = item.id ?? `toast-${Date.now()}-${++this.counter}`;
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
  success: make("success", 3500),
  error: make("error", 4500),
  warning: make("warning", 4000),
  info: make("info", 3500),
  default: make("default", 3500),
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
    messages: { loading: string; success: string | ((d: T) => string); error: string | ((e: unknown) => string) }
  ): Promise<T> => {
    const id = `promise-${Date.now()}`;
    toastStore.add({ id, type: "loading", title: messages.loading, duration: Infinity, dismissible: false });
    try {
      const data = await (typeof promise === "function" ? promise() : promise);
      toastStore.update(id, {
        type: "success",
        title: typeof messages.success === "function" ? messages.success(data) : messages.success,
        duration: 3500,
        dismissible: true,
      });
      return data;
    } catch (err) {
      toastStore.update(id, {
        type: "error",
        title: typeof messages.error === "function" ? messages.error(err) : messages.error,
        duration: 4500,
        dismissible: true,
      });
      throw err;
    }
  },
  dismiss: (id?: string) => toastStore.dismiss(id),
  clear: () => toastStore.dismiss(),
};
