/** What the app and the page tell each other. No imports: the app reads this file too. */

export type ToastActionType =
  | "favorite_add"
  | "favorite_remove"
  | "favorite_error"
  | "review_validation"
  | "review_restaurant_success"
  | "review_restaurant_error"
  | "review_driver_success"
  | "review_driver_error"
  | "order_cancel"
  | "order_place"
  | "cart_add"
  | "profile_update_success"
  | "profile_update_error"
  | "store_closed"
  | "chat_message"
  | "error";

export type ToastKind = "success" | "error" | "warning" | "info";

export interface PageToast {
  title?: string;
  description?: string;
  actionType?: ToastActionType;
  avatarUrl?: string;
  dishOptions?: string[];
  /** Milliseconds; `null` stays until it is swiped away. */
  duration?: number | null;
}

/** The black pill at the top of an iPhone. */
export interface Island {
  y: number;
  width: number;
  height: number;
}

export type ToPage =
  /** From now on the toasts come out of it. Only then: everywhere else they stay those of the web app. */
  | { type: "island"; island: Island }
  | { type: "show"; id: number; kind: ToastKind; toast: PageToast }
  | { type: "clear" }
  /** A finger on the toast: the page itself is never touched, it lies over the whole width of the app. */
  | { type: "touch"; phase: "down" | "move" | "up" | "cancel"; x: number; y: number };

export interface Area {
  x: number;
  y: number;
  width: number;
  height: number;
}

export type FromPage =
  | { type: "ready" }
  /** Where the toast is, `null` while it leaves. `isEmpty`: nothing is drawn any more. */
  | { type: "area"; area: Area | null; isEmpty: boolean }
  | { type: "press"; id: number; action: "viewOrder" | "reply" };
