import type { Tone } from "@/components/Pill";

export interface Label {
  label: string;
  tone: Tone;
}

type Labels = Record<string, Label>;

const ORDER: Labels = {
  PENDING: { label: "Chờ xác nhận", tone: "amber" },
  PLACED: { label: "Đã đặt", tone: "amber" },
  PREPARED: { label: "Món đã xong", tone: "blue" },
  PICKED: { label: "Đang giao", tone: "blue" },
  PREPARING: { label: "Đang chuẩn bị", tone: "amber" },
  DRIVER_ASSIGNED: { label: "Đã có tài xế", tone: "blue" },
  READY: { label: "Món đã xong", tone: "blue" },
  PICKED_UP: { label: "Đang giao", tone: "blue" },
  ARRIVED: { label: "Đã đến nơi", tone: "blue" },
  DELIVERED: { label: "Đã giao", tone: "green" },
  CANCELLED: { label: "Đã hủy", tone: "red" },
  REJECTED: { label: "Bị từ chối", tone: "red" },
};

const STORE: Labels = {
  OPEN: { label: "Đang mở", tone: "green" },
  CLOSED: { label: "Đã đóng", tone: "gray" },
  PENDING: { label: "Chờ duyệt", tone: "amber" },
  LOCKED: { label: "Bị khóa", tone: "red" },
  REJECTED: { label: "Bị từ chối", tone: "red" },
};

const DRIVER: Labels = {
  AVAILABLE: { label: "Sẵn sàng", tone: "green" },
  BUSY: { label: "Đang chạy đơn", tone: "amber" },
  OFFLINE: { label: "Ngoại tuyến", tone: "gray" },
};

const DOCUMENT: Labels = {
  APPROVED: { label: "Đã duyệt", tone: "green" },
  PENDING: { label: "Chờ duyệt", tone: "amber" },
  REJECTED: { label: "Từ chối", tone: "red" },
};

const TRANSACTION: Labels = {
  SUCCESS: { label: "Thành công", tone: "green" },
  PENDING: { label: "Đang xử lý", tone: "amber" },
  FAILED: { label: "Thất bại", tone: "red" },
};

/** A value that is new to the app is shown as it came. */
const reader = (labels: Labels, empty: string) => (value?: string | null) =>
  labels[value ?? ""] ?? { label: value || empty, tone: "gray" as const };

export const orderStatus = reader(ORDER, "Không rõ");
export const storeStatus = reader(STORE, "Không rõ");
export const driverStatus = reader(DRIVER, "Ngoại tuyến");
export const documentStatus = reader(DOCUMENT, "Chưa nộp");
export const transactionStatus = reader(TRANSACTION, "Không rõ");

export const optionsOf = (labels: Labels) => Object.entries(labels).map(([value, { label }]) => ({ value, label }));
export const STORE_OPTIONS = optionsOf(STORE);
export const DRIVER_OPTIONS = optionsOf(DRIVER);
export const TRANSACTION_OPTIONS = optionsOf(TRANSACTION);

export const accountState = (isActive?: boolean): Label =>
  isActive === false ? { label: "Đã khóa", tone: "red" } : { label: "Hoạt động", tone: "green" };
