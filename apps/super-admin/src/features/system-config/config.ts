import type { SystemParameter } from "@repo/types";
import { Activity, Clock, Settings, Truck, Wallet, type LucideIcon } from "@repo/ui";
import { vnd } from "@/shared/format";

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
    title: "Tài chính và hoa hồng",
    icon: Wallet,
    parts: {
      RESTAURANT_COMMISSION_RATE: { name: "Hoa hồng cửa hàng", kind: "percentage", unit: "%" },
      DRIVER_COMMISSION_RATE: { name: "Hoa hồng tài xế", kind: "percentage", unit: "%" },
    },
  },
  {
    id: "delivery",
    title: "Giao hàng",
    icon: Truck,
    parts: {
      DELIVERY_BASE_FEE: { name: "Phí giao cơ bản", kind: "currency", unit: "đ" },
      DELIVERY_BASE_DISTANCE: { name: "Quãng đường cơ bản", kind: "number", unit: "km" },
      DELIVERY_PER_KM_FEE: { name: "Phí mỗi km thêm", kind: "currency", unit: "đ" },
      DELIVERY_MIN_FEE: { name: "Phí giao tối thiểu", kind: "currency", unit: "đ" },
    },
  },
  {
    id: "operational",
    title: "Vận hành",
    icon: Activity,
    parts: {
      DRIVER_SEARCH_RADIUS_KM: { name: "Bán kính tìm tài xế", kind: "number", unit: "km" },
      DRIVER_ACCEPT_TIMEOUT_SEC: { name: "Thời gian tài xế nhận đơn", kind: "number", unit: "giây" },
      MAX_RESTAURANT_DISTANCE_KM: { name: "Khoảng cách cửa hàng tối đa", kind: "number", unit: "km" },
    },
  },
  {
    id: "timeouts",
    title: "Thời gian chờ",
    icon: Clock,
    parts: {
      RESTAURANT_RESPONSE_TIMEOUT_MINUTES: { name: "Chờ cửa hàng xác nhận", kind: "number", unit: "phút" },
      DRIVER_ASSIGNMENT_TIMEOUT_MINUTES: { name: "Chờ gán tài xế", kind: "number", unit: "phút" },
    },
  },
  {
    id: "general",
    title: "Chung",
    icon: Settings,
    parts: {
      SUPPORT_HOTLINE: { name: "Hotline hỗ trợ", kind: "text" },
      MAINTENANCE_MODE: { name: "Chế độ bảo trì", kind: "boolean" },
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
  if (kind === "boolean") return value === "true" ? "Đang bật" : "Đang tắt";
  if (!value) return "--";
  if (kind === "currency") return Number.isNaN(Number(value)) ? value : vnd(Number(value));
  if (kind === "percentage") return `${value.replace(".", ",")}%`;
  return kind === "number" ? `${value.replace(".", ",")} ${unit}` : value;
}

/** What is wrong with a value, before it is sent. */
export function errorOf(key: string, value: string) {
  const { kind } = aboutOf(key);
  const text = value.trim();
  if (!text) return "Nhập giá trị";
  if (kind === "text" || kind === "boolean") return undefined;
  const number = Number(text);
  if (!/^\d+(\.\d+)?$/.test(text) || Number.isNaN(number)) return "Chỉ nhập số";
  return kind === "percentage" && number > 100 ? "Từ 0 đến 100" : undefined;
}
