import { toast } from "@repo/ui";

/**
 * Mobile counterpart of the web `DynamicIslandToast` (sileo) facade.
 * Keeps the exact same call signature (`sileo.success({ title, description })`)
 * so ported feature code stays identical, while rendering through sonner-native.
 */
export type ToastActionType =
  | "favorite_add"
  | "favorite_remove"
  | "cart_add"
  | "order_place"
  | "order_cancel"
  | "new_message"
  | "store_closed"
  | "favorite_error"
  | "profile_update_success"
  | "profile_update_error"
  | "error";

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

const TITLE_OVERRIDES: Partial<Record<ToastActionType, string>> = {
  order_cancel: "Đơn Hàng Đã Được Hủy",
  order_place: "Đặt hàng thành công",
  cart_add: "Đã thêm vào giỏ hàng",
  store_closed: "Nhà hàng tạm đóng cửa",
};

type Kind = "success" | "error" | "warning" | "info";

function show(kind: Kind, opts: ExtendedToastOptions) {
  const title =
    (opts.actionType && TITLE_OVERRIDES[opts.actionType]) || opts.title || "";
  const options = {
    description: opts.description,
    duration: opts.duration,
    ...(opts.onViewOrder
      ? { action: { label: "Xem đơn", onClick: opts.onViewOrder } }
      : opts.onReply
        ? { action: { label: "Trả lời", onClick: opts.onReply } }
        : {}),
  };
  return toast[kind](title, options as never);
}

export const sileo = {
  success: (opts: ExtendedToastOptions) => show("success", opts),
  error: (opts: ExtendedToastOptions) => show("error", opts),
  warning: (opts: ExtendedToastOptions) => show("warning", opts),
  info: (opts: ExtendedToastOptions) => show("info", opts),
  clear: () => toast.dismiss(),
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
      success: (data: T) => opts.success(data).title ?? "Thành công",
      error: (err: unknown) => opts.error(err).title ?? "Có lỗi xảy ra",
    }),
};
