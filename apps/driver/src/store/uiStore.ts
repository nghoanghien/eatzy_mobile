import { create } from "zustand";

interface UIState {
  /** Global header visibility (hidden while scrolling down or in sub-views). */
  isHeaderVisible: boolean;
  /** Floating bottom navigation visibility (hidden while scrolling down or in drawers). */
  isBottomNavVisible: boolean;
  /** Order id of the chat conversation currently on screen (null when not viewing a chat). */
  activeChatOrderId: string | null;

  setHeaderVisible: (visible: boolean) => void;
  setBottomNavVisible: (visible: boolean) => void;
  setActiveChatOrderId: (orderId: string | null) => void;
}

export const useUIStore = create<UIState>((set) => ({
  isHeaderVisible: true,
  isBottomNavVisible: true,
  activeChatOrderId: null,

  setHeaderVisible: (visible) => set({ isHeaderVisible: visible }),
  setBottomNavVisible: (visible) => set({ isBottomNavVisible: visible }),
  setActiveChatOrderId: (orderId) => set({ activeChatOrderId: orderId }),
}));
