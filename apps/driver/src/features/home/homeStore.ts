import { create } from "zustand";
import type { Way } from "@/features/orders/stageInfo";

interface HomeState {
  /** Goes up with every tap on the button that brings the map back to the driver. */
  recenterKey: number;
  /** The panel of the order is open: it takes the place of the header and of the buttons. */
  isPanelOpen: boolean;
  /** To the store or to the customer, whichever comes next. */
  way: Way | null;
}

/** What the map, the header and the panels over the map have in common. */
export const useHomeStore = create<HomeState>(() => ({ recenterKey: 0, isPanelOpen: false, way: null }));

export const home = {
  recenter: () => useHomeStore.setState((s) => ({ recenterKey: s.recenterKey + 1 })),
  setWay: (way: { meters: number; seconds: number } | null) =>
    useHomeStore.setState({ way: way && { ...way, at: Date.now() } }),
  setPanelOpen: (isPanelOpen: boolean) => useHomeStore.setState({ isPanelOpen }),
};
