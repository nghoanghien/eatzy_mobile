import { toast, type ToastActionType, type ToastOptions, type ToastType } from "@/components/toast";

export type { ToastActionType };

/**
 * Same call signature as the web `sileo.*({ title, description, actionType, ... })` facade,
 * rendered by the app's own island toast (see `components/toast`).
 */
export interface ExtendedToastOptions {
  title?: string;
  description?: string;
  duration?: number;
  actionType?: ToastActionType;
  avatarUrl?: string;
  onViewOrder?: () => void;
  onReply?: () => void;
  dishOptions?: string[];
}

/** Pill titles the web fixes for some actions; the caller's title then only shows in the body. */
const FIXED_TITLES: Partial<Record<ToastActionType, string>> = {
  order_cancel: "Đơn Hàng Đã Được Hủy",
  order_place: "Đặt hàng thành công",
  cart_add: "Đã thêm vào giỏ hàng",
  store_closed: "Nhà hàng tạm đóng cửa",
};

function build(input: ExtendedToastOptions | string): ToastOptions & { title: string } {
  const o: ExtendedToastOptions = typeof input === "string" ? { title: input } : input;
  return {
    title: (o.actionType && FIXED_TITLES[o.actionType]) ?? o.title ?? "",
    bodyTitle: o.title,
    description: o.description,
    actionType: o.actionType,
    avatarUrl: o.avatarUrl,
    chips: o.dishOptions,
    ...(o.duration === undefined ? {} : { duration: o.duration === 0 ? Infinity : o.duration }),
    action: o.onViewOrder
      ? { label: "Xem đơn hàng", onClick: o.onViewOrder }
      : o.onReply
        ? { label: "Trả lời", onClick: o.onReply }
        : undefined,
  };
}

const emit = (kind: Exclude<ToastType, "default" | "loading">) => (opts: ExtendedToastOptions | string) => toast[kind](build(opts));

export const sileo = {
  success: emit("success"),
  error: emit("error"),
  warning: emit("warning"),
  info: emit("info"),
  clear: () => toast.clear(),
  promise: <T,>(
    promise: Promise<T>,
    opts: {
      loading: ExtendedToastOptions;
      success: (data: T) => ExtendedToastOptions;
      error: (error: unknown) => ExtendedToastOptions;
    }
  ) =>
    toast.promise(promise, {
      loading: opts.loading.title ?? "Đang xử lý...",
      success: (data) => build(opts.success(data)),
      error: (err) => build(opts.error(err)),
    }),
};
