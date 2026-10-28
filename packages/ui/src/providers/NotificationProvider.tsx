import React, { createContext, useContext, useState, ReactNode, useMemo, useCallback } from "react";
import { ExportNotification, ExportNotificationProps } from "../feedback/ExportNotification";

export interface NotificationContextValue {
  showNotification: (options: string | Partial<ExportNotificationProps>) => void;
  hideNotification: () => void;
}

const NotificationContext = createContext<NotificationContextValue | null>(null);

export const NotificationProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [isVisible, setIsVisible] = useState(false);
  const [props, setProps] = useState<Partial<ExportNotificationProps>>({
    message: "Thao tác thành công!",
    type: "success",
  });

  const showNotification = useCallback((opts: string | Partial<ExportNotificationProps>) => {
    if (typeof opts === "string") {
      setProps({ message: opts, type: "success" });
    } else {
      setProps(opts);
    }
    setIsVisible(true);
  }, []);

  const hideNotification = useCallback(() => {
    setIsVisible(false);
  }, []);

  const value = useMemo(
    () => ({
      showNotification,
      hideNotification,
    }),
    [showNotification, hideNotification]
  );

  return (
    <NotificationContext.Provider value={value}>
      {children}
      <ExportNotification
        isVisible={isVisible}
        onClose={hideNotification}
        message={props.message}
        type={props.type}
        autoHideDuration={props.autoHideDuration}
      />
    </NotificationContext.Provider>
  );
};

export function useNotification(): NotificationContextValue {
  const ctx = useContext(NotificationContext);
  if (!ctx) throw new Error("useNotification must be used within NotificationProvider");
  return ctx;
}
