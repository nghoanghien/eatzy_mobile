import { toast, type ToastIconName, type ToastOptions, type ToastTheme, type ToastType } from "@/components/toast";

/**
 * Same call signature as the web `sileo.*({ title, description, actionType, ... })` facade,
 * rendered through the app's own LiquidGlass toast system (see `components/toast`).
 */
export type ToastActionType =
  | "favorite_add"
  | "favorite_remove"
  | "favorite_error"
  | "cart_add"
  | "order_place"
  | "order_cancel"
  | "new_message"
  | "store_closed"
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

interface Preset {
  type?: ToastType;
  theme?: ToastTheme;
  icon?: ToastIconName;
  title?: string;
}

/** Rich presets for the web's custom toast bodies (heart, cart, order, store closed, chat...). */
const PRESETS: Partial<Record<ToastActionType, Preset>> = {
  favorite_add: { type: "success", theme: "rose", icon: "heart", title: "Đã thêm vào yêu thích" },
  favorite_remove: { type: "default", icon: "heart", title: "Đã xóa khỏi yêu thích" },
  favorite_error: { type: "error", icon: "heart" },
  cart_add: { type: "success", icon: "cart", title: "Đã thêm vào giỏ hàng" },
  order_place: { type: "success", icon: "receipt", title: "Đặt hàng thành công" },
  order_cancel: { type: "warning", icon: "receipt", title: "Đơn Hàng Đã Được Hủy" },
  new_message: { type: "info", icon: "message" },
  store_closed: { type: "error", icon: "store", title: "Nhà hàng tạm đóng cửa" },
  profile_update_success: { type: "success", icon: "user" },
  profile_update_error: { type: "error", icon: "user" },
};

function build(kind: ToastType, opts: ExtendedToastOptions | string): [string, ToastOptions] {
  const o: ExtendedToastOptions = typeof opts === "string" ? { title: opts } : opts;
  const preset = o.actionType ? PRESETS[o.actionType] : undefined;
  const title = preset?.title ?? o.title ?? "";
  return [
    title,
    {
      type: preset?.type ?? kind,
      theme: preset?.theme,
      icon: preset?.icon,
      description: o.description,
      duration: o.duration === 0 ? Infinity : o.duration,
      avatarUrl: o.avatarUrl,
      chips: o.dishOptions?.length ? o.dishOptions : undefined,
      action: o.onViewOrder
        ? { label: "Xem đơn", onClick: o.onViewOrder }
        : o.onReply
          ? { label: "Trả lời", onClick: o.onReply }
          : undefined,
    },
  ];
}

const emit = (kind: ToastType) => (opts: ExtendedToastOptions | string) => {
  const [title, options] = build(kind, opts);
  return toast[kind](title, options);
};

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
      success: (data) => opts.success(data).title ?? "Thành công",
      error: (err) => opts.error(err).title ?? "Có lỗi xảy ra",
    }),
};
