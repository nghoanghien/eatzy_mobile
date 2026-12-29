import type { NavTab } from "@repo/app-ui/kit";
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
} from "@repo/ui";
import type { PageId } from "./pages";

const LOOKS: Record<PageId, Omit<NavTab, "id">> = {
  dashboard: { name: "Overview", icon: LayoutDashboard },
  restaurants: { name: "Stores", icon: Store },
  drivers: { name: "Drivers", icon: Truck },
  customers: { name: "Customers", icon: Users },
  finance: { name: "Finance", icon: Wallet },
  promotions: { name: "Promos", icon: TicketPercent },
  "system-config": { name: "Settings", icon: Settings },
  admins: { name: "Admins", icon: ShieldCheck },
  profile: { name: "Profile", icon: UserCircle },
};

export const tabOf = (id: PageId): NavTab => ({ id, ...LOOKS[id] });
