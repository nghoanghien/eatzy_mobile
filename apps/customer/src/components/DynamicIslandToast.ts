import type { ToastActionType, ToastKind } from "@repo/toast-page";
import { haptic, playUiSound, type UiSoundName } from "@repo/ui";
import { toastChannel } from "@/components/toast";

export type { ToastActionType };

/** What the web app gives its `sileo.*`. The page in `packages/toast-page` draws it, with `sileo` itself. */
export interface ExtendedToastOptions {
  title?: string;
  description?: string;
  /** Milliseconds; 0 stays until it is swiped away. */
  duration?: number;
  actionType?: ToastActionType;
  avatarUrl?: string;
  onViewOrder?: () => void;
  onReply?: () => void;
  dishOptions?: string[];
}

const FEEL: Record<ToastKind, () => void> = {
  success: haptic.success,
  error: haptic.error,
  warning: haptic.warning,
  info: haptic.light,
};

const SOUND: Record<ToastKind, UiSoundName> = { success: "success", error: "error", warning: "warning", info: "tap" };

/** What these say was heard already, at the tap itself or with the message. */
const HEARD: ReadonlySet<ToastActionType | undefined> = new Set([
  "favorite_add",
  "favorite_remove",
  "cart_add",
  "order_place",
  "chat_message",
]);

const emit =
  (kind: ToastKind) =>
  ({ onViewOrder, onReply, duration, ...toast }: ExtendedToastOptions) => {
    FEEL[kind]();
    if (!HEARD.has(toast.actionType)) playUiSound(SOUND[kind]);
    toastChannel.show({
      kind,
      toast: { ...toast, ...(duration === undefined ? {} : { duration: duration || null }) },
      onViewOrder,
      onReply,
    });
  };

export const sileo = {
  success: emit("success"),
  error: emit("error"),
  warning: emit("warning"),
  info: emit("info"),
  clear: toastChannel.clear,
};
