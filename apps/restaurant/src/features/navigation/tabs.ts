import type { NavTab } from "@repo/app-ui/kit";
import {
  BarChart3,
  History,
  Package,
  ShoppingCart,
  Sparkles,
  Star,
  Store,
  User,
  UtensilsCrossed,
  Wallet,
} from "@repo/ui";

/** In the order of the bar on the web. */
export const TABS = [
  { id: "orders", name: "Orders", icon: ShoppingCart },
  { id: "menu", name: "Menu", icon: UtensilsCrossed },
  { id: "history", name: "History", icon: History },
  { id: "reviews", name: "Reviews", icon: Star },
  { id: "store", name: "Store", icon: Store },
  { id: "reports", name: "Reports", icon: BarChart3 },
  { id: "advisor", name: "Advisor", icon: Sparkles },
  { id: "inventory", name: "Stock", icon: Package },
  { id: "wallet", name: "Wallet", icon: Wallet },
  { id: "profile", name: "Profile", icon: User },
] as const satisfies readonly NavTab[];

export type TabId = (typeof TABS)[number]["id"];

export const FIRST_TAB: TabId = "orders";
