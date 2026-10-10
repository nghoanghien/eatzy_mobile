export type RestaurantNavTabId =
  | "orders"
  | "menu"
  | "history"
  | "reviews"
  | "store"
  | "reports"
  | "wallet"
  | "profile";

export interface RestaurantNavTab {
  id: RestaurantNavTabId;
  label: string;
  icon: string; // or component
  route: string;
  badge?: number;
}
