import type { PageToast, ToastKind } from "@repo/toast-page";

export interface ToastRequest {
  id: number;
  kind: ToastKind;
  toast: PageToast;
  onViewOrder?: () => void;
  onReply?: () => void;
}

/** `null` takes the toast away. */
type Listener = (request: ToastRequest | null) => void;

let listener: Listener | null = null;
let waiting: ToastRequest | null = null;
let counter = 0;

/** There is only ever one toast, as on the web: the next one takes the place of the last. */
export const toastChannel = {
  show(request: Omit<ToastRequest, "id">) {
    const next = { ...request, id: ++counter };
    if (listener) listener(next);
    else waiting = next;
  },
  clear() {
    waiting = null;
    listener?.(null);
  },
  /** For the page that draws the toasts, once it can. Gives it the toast that was asked for before. */
  connect(next: Listener) {
    listener = next;
    if (waiting) next(waiting);
    waiting = null;
    return () => {
      if (listener === next) listener = null;
    };
  },
};
