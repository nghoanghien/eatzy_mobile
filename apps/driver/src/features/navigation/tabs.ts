import type { NavTab } from "@repo/app-ui/kit";
import { History, Home, Settings, UserCircle, Wallet } from "@repo/ui";

export const TABS = [
  { id: "history", name: "History", icon: History },
  { id: "wallet", name: "Wallet", icon: Wallet },
  { id: "home", name: "Home", icon: Home },
  { id: "settings", name: "Settings", icon: Settings },
  { id: "profile", name: "Profile", icon: UserCircle },
] as const satisfies readonly NavTab[];

export type TabId = (typeof TABS)[number]["id"];

export const FIRST_TAB: TabId = "home";
