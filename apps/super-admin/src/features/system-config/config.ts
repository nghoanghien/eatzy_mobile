import type { SystemParameter } from "@repo/types";
import { Activity, Clock, Settings, Truck, Wallet, type LucideIcon } from "@repo/ui";
import { vnd } from "@repo/app-ui/format";

type Kind = "percentage" | "currency" | "number" | "text" | "boolean";
interface About {
  name: string;
  kind: Kind;
  unit?: string;
}

interface Group {
  id: string;
  title: string;
  icon: LucideIcon;
  parts: Record<string, About>;
}

export const GROUPS: Group[] = [
  {
    id: "financial",
    title: "Finance and Commission",
    icon: Wallet,
    parts: {
      RESTAURANT_COMMISSION_RATE: { name: "Store commission", kind: "percentage", unit: "%" },
      DRIVER_COMMISSION_RATE: { name: "Driver commission", kind: "percentage", unit: "%" },
    },
  },
  {
    id: "delivery",
    title: "Delivery",
    icon: Truck,
    parts: {
      DELIVERY_BASE_FEE: { name: "Base delivery fee", kind: "currency", unit: "đ" },
      DELIVERY_BASE_DISTANCE: { name: "Base distance", kind: "number", unit: "km" },
      DELIVERY_PER_KM_FEE: { name: "Fee per extra km", kind: "currency", unit: "đ" },
      DELIVERY_MIN_FEE: { name: "Minimum delivery fee", kind: "currency", unit: "đ" },
    },
  },
  {
    id: "operational",
    title: "Operations",
    icon: Activity,
    parts: {
      DRIVER_SEARCH_RADIUS_KM: { name: "Driver search radius", kind: "number", unit: "km" },
      DRIVER_ACCEPT_TIMEOUT_SEC: { name: "Time for a driver to accept", kind: "number", unit: "sec" },
      MAX_RESTAURANT_DISTANCE_KM: { name: "Maximum store distance", kind: "number", unit: "km" },
    },
  },
  {
    id: "timeouts",
    title: "Timeouts",
    icon: Clock,
    parts: {
      RESTAURANT_RESPONSE_TIMEOUT_MINUTES: { name: "Wait for the store to confirm", kind: "number", unit: "min" },
      DRIVER_ASSIGNMENT_TIMEOUT_MINUTES: { name: "Wait for a driver", kind: "number", unit: "min" },
    },
  },
  {
    id: "general",
    title: "General",
    icon: Settings,
    parts: {
      SUPPORT_HOTLINE: { name: "Support hotline", kind: "text" },
      MAINTENANCE_MODE: { name: "Maintenance mode", kind: "boolean" },
    },
  },
];

const ABOUT = Object.assign({}, ...GROUPS.map(({ parts }) => parts)) as Record<string, About>;

/** A parameter this app does not know yet is a text, under its own key. */
export const aboutOf = (key: string): About => ABOUT[key] ?? { name: key, kind: "text" };

/** The groups that have something in them. What is new to the app goes to the last one. */
export function groupsOf(configs: SystemParameter[]) {
  return GROUPS.map((group) => ({
    ...group,
    configs: configs.filter(({ configKey }) => (ABOUT[configKey] ? configKey in group.parts : group.id === "general")),
  })).filter(({ configs: inside }) => inside.length > 0);
}

export function valueOf(key: string, value: string) {
  const { kind, unit } = aboutOf(key);
  if (kind === "boolean") return value === "true" ? "On" : "Off";
  if (!value) return "--";
  if (kind === "currency") return Number.isNaN(Number(value)) ? value : vnd(Number(value));
  if (kind === "percentage") return `${value}%`;
  return kind === "number" ? `${value} ${unit}` : value;
}

/** What is wrong with a value, before it is sent. */
export function errorOf(key: string, value: string) {
  const { kind } = aboutOf(key);
  const text = value.trim();
  if (!text) return "Enter a value";
  if (kind === "text" || kind === "boolean") return undefined;
  const number = Number(text);
  if (!/^\d+(\.\d+)?$/.test(text) || Number.isNaN(number)) return "Numbers only";
  return kind === "percentage" && number > 100 ? "From 0 to 100" : undefined;
}
