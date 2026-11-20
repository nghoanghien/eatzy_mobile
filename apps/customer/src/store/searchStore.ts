import { create } from "zustand";

/**
 * Search state shared between the global search overlay, the header and the Home screen.
 * On web this lives in the URL query (?q=&minPrice=...); native has no URL bar so we keep it in a store.
 */
interface SearchState {
  /** `null` = not searching. An empty string is still "search mode" (browse all). */
  q: string | null;
  minPrice?: number;
  maxPrice?: number;
  sort?: string;
  category: string | null;
  setSearch: (next: Partial<Omit<SearchState, "setSearch" | "clearSearch">>) => void;
  clearSearch: () => void;
}

export const useSearchStore = create<SearchState>((set) => ({
  q: null,
  minPrice: undefined,
  maxPrice: undefined,
  sort: undefined,
  category: null,
  setSearch: (next) => set(next),
  clearSearch: () => set({ q: null, minPrice: undefined, maxPrice: undefined, sort: undefined, category: null }),
}));
