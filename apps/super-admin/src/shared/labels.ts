import type { Tone } from "@/components/Pill";

export interface Label {
  label: string;
  tone: Tone;
}

type Labels = Record<string, Label>;

const ORDER: Labels = {
  PENDING: { label: "Awaiting confirmation", tone: "amber" },
  PLACED: { label: "Placed", tone: "amber" },
  PREPARED: { label: "Ready", tone: "blue" },
  PICKED: { label: "Delivering", tone: "blue" },
  PREPARING: { label: "Preparing", tone: "amber" },
  DRIVER_ASSIGNED: { label: "Driver assigned", tone: "blue" },
  READY: { label: "Ready", tone: "blue" },
  PICKED_UP: { label: "Delivering", tone: "blue" },
  ARRIVED: { label: "Arrived", tone: "blue" },
  DELIVERED: { label: "Delivered", tone: "green" },
  CANCELLED: { label: "Cancelled", tone: "red" },
  REJECTED: { label: "Rejected", tone: "red" },
};

const STORE: Labels = {
  OPEN: { label: "Open", tone: "green" },
  CLOSED: { label: "Closed", tone: "gray" },
  PENDING: { label: "Pending", tone: "amber" },
  LOCKED: { label: "Locked", tone: "red" },
  REJECTED: { label: "Rejected", tone: "red" },
};

const DRIVER: Labels = {
  AVAILABLE: { label: "Available", tone: "green" },
  BUSY: { label: "On a trip", tone: "amber" },
  OFFLINE: { label: "Offline", tone: "gray" },
};

const DOCUMENT: Labels = {
  APPROVED: { label: "Approved", tone: "green" },
  PENDING: { label: "Pending", tone: "amber" },
  REJECTED: { label: "Rejected", tone: "red" },
};

const TRANSACTION: Labels = {
  SUCCESS: { label: "Completed", tone: "green" },
  PENDING: { label: "In progress", tone: "amber" },
  FAILED: { label: "Failed", tone: "red" },
};

/** A value that is new to the app is shown as it came. */
const reader = (labels: Labels, empty: string) => (value?: string | null) =>
  labels[value ?? ""] ?? { label: value || empty, tone: "gray" as const };

export const orderStatus = reader(ORDER, "Unknown");
export const storeStatus = reader(STORE, "Unknown");
export const driverStatus = reader(DRIVER, "Offline");
export const documentStatus = reader(DOCUMENT, "Not submitted");
export const transactionStatus = reader(TRANSACTION, "Unknown");

export const optionsOf = (labels: Labels) => Object.entries(labels).map(([value, { label }]) => ({ value, label }));
export const STORE_OPTIONS = optionsOf(STORE);
export const DRIVER_OPTIONS = optionsOf(DRIVER);
export const TRANSACTION_OPTIONS = optionsOf(TRANSACTION);

export const accountState = (isActive?: boolean): Label =>
  isActive === false ? { label: "Locked", tone: "red" } : { label: "Active", tone: "green" };
