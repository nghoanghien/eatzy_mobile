import { create } from "zustand";
import { tellOverlay } from "@repo/ui";

/** The drawers move at once; the pages that follow this store take their time to render. */
export const CART_OVERLAY = "cart";
export const ORDERS_OVERLAY = "orders";
export const SEARCH_OVERLAY = "search";
export const MENU_OVERLAY = "menu";
export const LOCATION_OVERLAY = "location";
export const SAVED_ADDRESSES_OVERLAY = "saved-addresses";

interface UIState {
  isCartOpen: boolean;
  isOrdersDrawerOpen: boolean;
  isLocationPickerOpen: boolean;
  isSavedAddressesOpen: boolean;
  isMenuOpen: boolean;
  /** The menu button is hidden, for the menu has grown out of it. */
  isMenuButtonAway: boolean;
  isRecommendedMode: boolean;
  isSearchOpen: boolean;
  /** Global header visibility (web: `searchHeaderVisibility` window event). */
  isHeaderVisible: boolean;
  /** Floating bottom navigation visibility (hidden while scrolling down). */
  isBottomNavVisible: boolean;
  /** Category photo behind Home, reused (blurred) by the layers opened over it. */
  homePhoto: string | null;
  /** Open the orders drawer on the next page change, which otherwise closes every drawer. */
  reopenOrders: boolean;
  /** Goes up each time something other than the bottom bar asks for the page with the current orders. */
  ordersAsked: number;
  /** One of them is open on a phone, over the whole screen. */
  isOrderShown: boolean;

  askOrders: () => void;
  setOrderShown: (shown: boolean) => void;
  setReopenOrders: (reopen: boolean) => void;
  setHomePhoto: (url: string | null) => void;
  setCartOpen: (open: boolean) => void;
  setOrdersDrawerOpen: (open: boolean) => void;
  setLocationPickerOpen: (open: boolean) => void;
  setSavedAddressesOpen: (open: boolean) => void;
  setMenuOpen: (open: boolean) => void;
  setMenuButtonAway: (away: boolean) => void;
  setRecommendedMode: (active: boolean) => void;
  setSearchOpen: (open: boolean) => void;
  setHeaderVisible: (visible: boolean) => void;
  setBottomNavVisible: (visible: boolean) => void;
}

export const useUIStore = create<UIState>((set) => ({
  isCartOpen: false,
  isOrdersDrawerOpen: false,
  isLocationPickerOpen: false,
  isSavedAddressesOpen: false,
  isMenuOpen: false,
  isMenuButtonAway: false,
  isRecommendedMode: false,
  isSearchOpen: false,
  isHeaderVisible: true,
  isBottomNavVisible: true,
  homePhoto: null,
  reopenOrders: false,
  ordersAsked: 0,
  isOrderShown: false,

  askOrders: () => set((s) => ({ ordersAsked: s.ordersAsked + 1 })),
  setOrderShown: (shown) => set({ isOrderShown: shown }),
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
  setMenuOpen: (open) => {
    tellOverlay(MENU_OVERLAY, open);
    set({ isMenuOpen: open });
  },
  setMenuButtonAway: (away) => set({ isMenuButtonAway: away }),
  setRecommendedMode: (active) => set({ isRecommendedMode: active }),
  setSearchOpen: (open) => {
    tellOverlay(SEARCH_OVERLAY, open);
    set({ isSearchOpen: open });
  },
  setHeaderVisible: (visible) => set({ isHeaderVisible: visible }),
  setBottomNavVisible: (visible) => set({ isBottomNavVisible: visible }),
}));
