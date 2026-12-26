import { create } from "zustand";
import { tellOverlay } from "@repo/ui";

/** The drawers move at once; the pages that follow this store take their time to render. */
export const CART_OVERLAY = "cart";
export const ORDERS_OVERLAY = "orders";
export const SEARCH_OVERLAY = "search";
export const LOCATION_OVERLAY = "location";
export const SAVED_ADDRESSES_OVERLAY = "saved-addresses";

interface UIState {
  isCartOpen: boolean;
  isOrdersDrawerOpen: boolean;
  isLocationPickerOpen: boolean;
  isSavedAddressesOpen: boolean;
  isMenuOpen: boolean;
  isRecommendedMode: boolean;
  isSearchOpen: boolean;
  /** Global header visibility (web: `searchHeaderVisibility` window event). */
  isHeaderVisible: boolean;
  /** Floating bottom navigation visibility (hidden while scrolling down). */
  isBottomNavVisible: boolean;
  /** Order id of the chat conversation currently on screen (null when not viewing a chat). */
  activeChatOrderId: string | null;
  /** Category photo behind Home, reused (blurred) by the layers opened over it. */
  homePhoto: string | null;
  /** Open the orders drawer on the next page change, which otherwise closes every drawer. */
  reopenOrders: boolean;

  setReopenOrders: (reopen: boolean) => void;
  setHomePhoto: (url: string | null) => void;
  setCartOpen: (open: boolean) => void;
  setOrdersDrawerOpen: (open: boolean) => void;
  setLocationPickerOpen: (open: boolean) => void;
  setSavedAddressesOpen: (open: boolean) => void;
  setMenuOpen: (open: boolean) => void;
  setRecommendedMode: (active: boolean) => void;
  setSearchOpen: (open: boolean) => void;
  setHeaderVisible: (visible: boolean) => void;
  setBottomNavVisible: (visible: boolean) => void;
  setActiveChatOrderId: (orderId: string | null) => void;
}

export const useUIStore = create<UIState>((set) => ({
  isCartOpen: false,
  isOrdersDrawerOpen: false,
  isLocationPickerOpen: false,
  isSavedAddressesOpen: false,
  isMenuOpen: false,
  isRecommendedMode: false,
  isSearchOpen: false,
  isHeaderVisible: true,
  isBottomNavVisible: true,
  activeChatOrderId: null,
  homePhoto: null,
  reopenOrders: false,

  setReopenOrders: (reopen) => set({ reopenOrders: reopen }),
  setHomePhoto: (url) => set({ homePhoto: url }),
  setCartOpen: (open) => {
    tellOverlay(CART_OVERLAY, open);
    set({ isCartOpen: open });
  },
  setOrdersDrawerOpen: (open) => {
    tellOverlay(ORDERS_OVERLAY, open);
    set({ isOrdersDrawerOpen: open });
  },
  setLocationPickerOpen: (open) => {
    tellOverlay(LOCATION_OVERLAY, open);
    set({ isLocationPickerOpen: open });
  },
  setSavedAddressesOpen: (open) => {
    tellOverlay(SAVED_ADDRESSES_OVERLAY, open);
    set({ isSavedAddressesOpen: open });
  },
  setMenuOpen: (open) => set({ isMenuOpen: open }),
  setRecommendedMode: (active) => set({ isRecommendedMode: active }),
  setSearchOpen: (open) => {
    tellOverlay(SEARCH_OVERLAY, open);
    set({ isSearchOpen: open });
  },
  setHeaderVisible: (visible) => set({ isHeaderVisible: visible }),
  setBottomNavVisible: (visible) => set({ isBottomNavVisible: visible }),
  setActiveChatOrderId: (orderId) => set({ activeChatOrderId: orderId }),
}));
