import React, { createContext, useContext, useMemo, useCallback, ReactNode, useEffect } from "react";
import { Toaster, toast as sonnerToast } from "sonner-native";
import { NOTIFICATION_CONFIG } from "@repo/config";
import { setGlobalErrorNotifier } from "@repo/lib";
import { haptic } from "../utils/haptics";
import { CheckCircle2, AlertCircle, AlertTriangle, Info } from "../icons";
import { ExportNotificationProps } from "../feedback/ExportNotification";
import {
  createNotifyFacade,
  sanitizeToastMessage,
  shouldDeduplicate,
  resetToastDeduplication,
  type ToastOptions,
} from "./notificationLogic";

export { sanitizeToastMessage, shouldDeduplicate, resetToastDeduplication, type ToastOptions };

/**
 * Global Notification Facade for Eatzy Mobile.
 * Injects sonner-native and haptics backend into the pure facade logic.
 */
export const notify = createNotifyFacade(sonnerToast, haptic);

// Direct export of underlying toast object and Toaster
export const toast = sonnerToast;
export { Toaster };

// Initialize global error bridge with @repo/lib on module load
try {
  setGlobalErrorNotifier((msg: string) => {
    notify.error(msg);
  });
} catch {
  // Ignore in environments where @repo/lib is not loaded
}

export interface NotificationContextValue {
  showNotification: (options: string | Partial<ExportNotificationProps>) => void;
  hideNotification: () => void;
  notify: typeof notify;
}

const NotificationContext = createContext<NotificationContextValue | null>(null);

export const NotificationProvider: React.FC<{ children: ReactNode; renderToaster?: boolean }> = ({ children, renderToaster = true }) => {
  useEffect(() => {
    // Re-ensure error bridge is wired (apps that bring their own toaster install their own bridge)
    if (!renderToaster) return;
    setGlobalErrorNotifier((msg: string) => {
      notify.error(msg);
    });
  }, [renderToaster]);

  const showNotification = useCallback((opts: string | Partial<ExportNotificationProps>) => {
    if (typeof opts === "string") {
      notify.success(opts);
      return;
    }

    const message = opts.message || "Thao tác thành công!";
    const type = opts.type || "success";
    const duration = opts.autoHideDuration ?? NOTIFICATION_CONFIG.DEFAULT_DURATION_MS;
    const description = opts.format ? `Định dạng: ${opts.format}` : undefined;

    switch (type) {
      case "error":
        notify.error(message, { duration, description });
        break;
      case "warning":
        notify.warning(message, { duration, description });
        break;
      case "info":
        notify.info(message, { duration, description });
        break;
      case "success":
      default:
        notify.success(message, { duration, description });
        break;
    }
  }, []);

  const hideNotification = useCallback(() => {
    notify.dismiss();
  }, []);

  const value = useMemo(
    () => ({
      showNotification,
      hideNotification,
      notify,
    }),
    [showNotification, hideNotification]
  );

  return (
    <NotificationContext.Provider value={value}>
      {children}
      {renderToaster && (
      <Toaster
        position={NOTIFICATION_CONFIG.POSITION}
        swipeToDismissDirection={NOTIFICATION_CONFIG.SWIPE_DIRECTION}
        duration={NOTIFICATION_CONFIG.DEFAULT_DURATION_MS}
        visibleToasts={NOTIFICATION_CONFIG.MAX_VISIBLE_TOASTS}
        offset={NOTIFICATION_CONFIG.TOP_OFFSET}
        theme="dark"
        closeButton={false}
        richColors={false}
        toastOptions={{
          style: {
            backgroundColor: "#1E1E1E",
            borderColor: "#2A2A2A",
            borderWidth: 1,
            borderRadius: 20,
            paddingHorizontal: 16,
            paddingVertical: 14,
            shadowColor: "#000000",
            shadowOffset: { width: 0, height: 8 },
            shadowOpacity: 0.35,
            shadowRadius: 16,
            elevation: 10,
          },
          titleStyle: {
            fontFamily: "PlusJakartaSans-SemiBold",
            fontSize: 14,
            color: "#FFFFFF",
          },
          descriptionStyle: {
            fontFamily: "PlusJakartaSans-Regular",
            fontSize: 13,
            color: "#9CA3AF",
          },
        }}
        icons={{
          success: <CheckCircle2 size={20} color="#A3E635" />,
          error: <AlertCircle size={20} color="#F87171" />,
          warning: <AlertTriangle size={20} color="#FBBF24" />,
          info: <Info size={20} color="#60A5FA" />,
        }}
      />
      )}
    </NotificationContext.Provider>
  );
};

export function useNotification(): NotificationContextValue {
  const ctx = useContext(NotificationContext);
  if (!ctx) {
    // If used outside NotificationProvider, provide safe fallback pointing to standalone notify
    return {
      showNotification: (opts) => {
        if (typeof opts === "string") notify.success(opts);
        else notify.success(opts.message || "Thao tác thành công!");
      },
      hideNotification: () => notify.dismiss(),
      notify,
    };
  }
  return ctx;
}
