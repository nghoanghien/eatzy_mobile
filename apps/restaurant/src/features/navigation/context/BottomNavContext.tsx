import React, { createContext, useContext, useState, useMemo } from "react";
import { RestaurantNavTabId } from "../types/navigation.types";

interface BottomNavContextType {
  isVisible: boolean;
  setIsVisible: (visible: boolean) => void;
  activeTab: RestaurantNavTabId;
  setActiveTab: (tab: RestaurantNavTabId) => void;
}

const BottomNavContext = createContext<BottomNavContextType | undefined>(undefined);

export const BottomNavProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isVisible, setIsVisible] = useState(true);
  const [activeTab, setActiveTab] = useState<RestaurantNavTabId>("orders");

  const value = useMemo(
    () => ({
      isVisible,
      setIsVisible,
      activeTab,
      setActiveTab,
    }),
    [isVisible, activeTab]
  );

  return (
    <BottomNavContext.Provider value={value}>
      {children}
    </BottomNavContext.Provider>
  );
};

export function useBottomNav() {
  const context = useContext(BottomNavContext);
  if (!context) {
    // Return sensible fallback if used outside provider
    return {
      isVisible: true,
      setIsVisible: () => {},
      activeTab: "orders" as RestaurantNavTabId,
      setActiveTab: () => {},
    };
  }
  return context;
}
