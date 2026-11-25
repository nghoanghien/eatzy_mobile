import { create } from "zustand";

interface HomeState {
  /** Goes up with every tap on the button that brings the map back to the driver. */
  recenterKey: number;
  /** The panel of the order is open: it takes the place of the header and of the buttons. */
  isPanelOpen: boolean;
}

/** What the map, the header and the panels over the map have in common. */
export const useHomeStore = create<HomeState>(() => ({ recenterKey: 0, isPanelOpen: false }));

export const home = {
  recenter: () => useHomeStore.setState((s) => ({ recenterKey: s.recenterKey + 1 })),
  setPanelOpen: (isPanelOpen: boolean) => useHomeStore.setState({ isPanelOpen }),
};
