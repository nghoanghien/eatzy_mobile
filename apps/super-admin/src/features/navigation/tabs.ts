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
  { id: "dashboard", name: "Tổng quan", icon: LayoutDashboard },
  { id: "restaurants", name: "Cửa hàng", icon: Store },
  { id: "drivers", name: "Tài xế", icon: Truck },
  { id: "customers", name: "Khách hàng", icon: Users },
  { id: "finance", name: "Tài chính", icon: Wallet },
  { id: "promotions", name: "Khuyến mãi", icon: TicketPercent },
  { id: "system-config", name: "Cấu hình", icon: Settings },
  { id: "permissions", name: "Phân quyền", icon: ShieldCheck },
  { id: "profile", name: "Cá nhân", icon: UserCircle },
] as const satisfies readonly AdminTab[];

export type TabId = (typeof TABS)[number]["id"];

export const FIRST_TAB: TabId = "dashboard";
