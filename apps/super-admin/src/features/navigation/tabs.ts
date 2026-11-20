import {
  LayoutDashboard,
  Settings,
  ShieldCheck,
  Store,
  TicketPercent,
  Truck,
  UserCircle,
  Users,
  Wallet,
  type LucideIcon,
} from "@repo/ui";

export interface AdminTab {
  /** The file in `app/(protected)/(tabs)`. */
  id: string;
  /** Under its icon. */
  name: string;
  icon: LucideIcon;
}

/** In the order of the menu on the web. */
export const TABS = [
  { id: "dashboard", name: "Overview", icon: LayoutDashboard },
  { id: "restaurants", name: "Stores", icon: Store },
  { id: "drivers", name: "Drivers", icon: Truck },
  { id: "customers", name: "Customers", icon: Users },
  { id: "finance", name: "Finance", icon: Wallet },
  { id: "promotions", name: "Promos", icon: TicketPercent },
  { id: "system-config", name: "Settings", icon: Settings },
  { id: "permissions", name: "Roles", icon: ShieldCheck },
  { id: "profile", name: "Profile", icon: UserCircle },
] as const satisfies readonly AdminTab[];

export type TabId = (typeof TABS)[number]["id"];

export const FIRST_TAB: TabId = "dashboard";
