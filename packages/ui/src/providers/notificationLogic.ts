import { NOTIFICATION_CONFIG } from "@repo/config";

let lastToast = {
  message: "",
  type: "",
  timestamp: 0,
  toastId: "" as string | number,
};

/**
 * Reset internal deduplication state (useful for test teardown)
 */
export function resetToastDeduplication(): void {
  lastToast = {
    message: "",
    type: "",
    timestamp: 0,
    toastId: "",
  };
}

/**
 * Sanitize sensitive data from toast messages before display.
 * Strips Bearer tokens, passwords, credit card numbers.
 */
export function sanitizeToastMessage(message: string): string {
  if (!message || typeof message !== "string") return "";

  let sanitized = message;
  // 1. Mask Bearer token
  sanitized = sanitized.replace(/Bearer\s+[a-zA-Z0-9_\-\.]+/gi, "Bearer ***");
  // 2. Mask 16-digit credit card numbers
  sanitized = sanitized.replace(/\b(?:\d[ -]?){13,16}\b/g, (match) => {
    const clean = match.replace(/\D/g, "");
    if (clean.length >= 13 && clean.length <= 16) {
      return `**** **** **** ${clean.slice(-4)}`;
    }
    return match;
  });
  // 3. Mask password patterns in json/strings
  sanitized = sanitized.replace(/("?password"?\s*[:=]\s*)"[^"]+"/gi, '$1"***"');

  return sanitized;
}

/**
 * Check if the incoming message is an identical consecutive duplicate within the deduplication window
 */
export function shouldDeduplicate(
  message: string,
  type: string,
  now = Date.now(),
  windowMs = NOTIFICATION_CONFIG.DEDUPLICATION_WINDOW_MS
): boolean {
  if (
    lastToast.message === message &&
    lastToast.type === type &&
    now - lastToast.timestamp < windowMs
  ) {
    return true;
  }
  return false;
}

export type ToastOptions = {
  id?: string | number;
  duration?: number;
  description?: string;
  action?: {
    label: string;
    onClick: () => void;
  };
  cancel?: {
    label: string;
    onClick: () => void;
  };
  onDismiss?: () => void;
  onAutoClose?: () => void;
};

export interface ToastBackend {
  success: (msg: string, data?: any) => string | number;
  error: (msg: string, data?: any) => string | number;
  warning: (msg: string, data?: any) => string | number;
  info: (msg: string, data?: any) => string | number;
  promise: <T>(promise: Promise<T>, options: any) => string | number;
  dismiss: (id?: string | number) => void;
}

export interface HapticBackend {
  success: () => void;
  error: () => void;
  warning: () => void;
  light: () => void;
}

/**
 * Factory to create notify facade with injected toast and haptics backends
 */
export function createNotifyFacade(toastBackend: ToastBackend, hapticBackend: HapticBackend) {
  return {
    success(message: string, options?: ToastOptions): string | number {
      const cleanMsg = sanitizeToastMessage(message);
      const now = Date.now();
      if (shouldDeduplicate(cleanMsg, "success", now)) {
        return lastToast.toastId;
      }

      hapticBackend.success();
      const id = toastBackend.success(cleanMsg, {
        duration: options?.duration ?? NOTIFICATION_CONFIG.DEFAULT_DURATION_MS,
        description: options?.description,
        action: options?.action,
        cancel: options?.cancel,
        onDismiss: options?.onDismiss,
        onAutoClose: options?.onAutoClose,
        id: options?.id,
      });

      lastToast = { message: cleanMsg, type: "success", timestamp: now, toastId: id };
      return id;
    },

    error(message: string, options?: ToastOptions): string | number {
      const cleanMsg = sanitizeToastMessage(message);
      const now = Date.now();
      if (shouldDeduplicate(cleanMsg, "error", now)) {
        return lastToast.toastId;
      }

      hapticBackend.error();
      const id = toastBackend.error(cleanMsg, {
        duration: options?.duration ?? NOTIFICATION_CONFIG.DEFAULT_DURATION_MS,
        description: options?.description,
        action: options?.action,
        cancel: options?.cancel,
        onDismiss: options?.onDismiss,
        onAutoClose: options?.onAutoClose,
        id: options?.id,
      });

      lastToast = { message: cleanMsg, type: "error", timestamp: now, toastId: id };
      return id;
    },

    warning(message: string, options?: ToastOptions): string | number {
      const cleanMsg = sanitizeToastMessage(message);
      const now = Date.now();
      if (shouldDeduplicate(cleanMsg, "warning", now)) {
        return lastToast.toastId;
      }

      hapticBackend.warning();
      const id = toastBackend.warning(cleanMsg, {
        duration: options?.duration ?? NOTIFICATION_CONFIG.DEFAULT_DURATION_MS,
        description: options?.description,
        action: options?.action,
        cancel: options?.cancel,
        onDismiss: options?.onDismiss,
        onAutoClose: options?.onAutoClose,
        id: options?.id,
      });

      lastToast = { message: cleanMsg, type: "warning", timestamp: now, toastId: id };
      return id;
    },

    info(message: string, options?: ToastOptions): string | number {
      const cleanMsg = sanitizeToastMessage(message);
      const now = Date.now();
      if (shouldDeduplicate(cleanMsg, "info", now)) {
        return lastToast.toastId;
      }

      hapticBackend.light();
      const id = toastBackend.info(cleanMsg, {
        duration: options?.duration ?? NOTIFICATION_CONFIG.DEFAULT_DURATION_MS,
        description: options?.description,
        action: options?.action,
        cancel: options?.cancel,
        onDismiss: options?.onDismiss,
        onAutoClose: options?.onAutoClose,
        id: options?.id,
      });

      lastToast = { message: cleanMsg, type: "info", timestamp: now, toastId: id };
      return id;
    },

    promise<T>(
      promise: Promise<T>,
      options: {
        loading: string;
        success: string | ((data: T) => string);
        error: string | ((error: unknown) => string);
      }
    ): string | number {
      return toastBackend.promise(promise, {
        loading: options.loading,
        success: (res: any) => {
          hapticBackend.success();
          return typeof options.success === "function" ? options.success(res) : options.success;
        },
        error: (err: any) => {
          hapticBackend.error();
          return typeof options.error === "function" ? options.error(err) : options.error;
        },
      });
    },

    dismiss(id?: string | number): void {
      toastBackend.dismiss(id);
    },
  };
}
