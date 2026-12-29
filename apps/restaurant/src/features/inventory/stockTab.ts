import { useEffect, useState } from "react";
import { openPage } from "@repo/app-ui/kit";

export type StockTab = "stock" | "recipes" | "suppliers" | "shifts" | "hours";

let wanted: StockTab | null = null;
const listeners = new Set<(tab: StockTab) => void>();

/** Opens the page of the stock at one of its parts. */
export function openStock(tab: StockTab) {
  if (listeners.size > 0) listeners.forEach((listener) => listener(tab));
  else wanted = tab;
  openPage("inventory");
}

export function useStockTab() {
  const [tab, setTab] = useState<StockTab>(() => wanted ?? "stock");
  useEffect(() => {
    wanted = null;
    listeners.add(setTab);
    return () => {
      listeners.delete(setTab);
    };
  }, []);
  return [tab, setTab] as const;
}
