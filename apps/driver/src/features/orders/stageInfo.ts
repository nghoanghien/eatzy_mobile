import { count, vnd } from "@repo/app-ui/format";
import type { Tone } from "@repo/app-ui/kit";
import type { OrderResponse } from "@repo/types";
import { isWorking, stageOf, type Stage } from "./driverOrder";

/** What is left of the way, as the map found it. */
export interface Way {
  meters: number;
  seconds: number;
  /** When it was found out. */
  at: number;
}

export const STAGE_TONES: Record<Stage, Tone> = {
  DRIVER_ASSIGNED: "amber",
  READY: "green",
  PICKED_UP: "blue",
  ARRIVED: "purple",
};

/** The driver takes the money at the door. */
export const isCash = ({ paymentMethod }: OrderResponse) => paymentMethod === "COD" || paymentMethod === "CASH";

const items = (order: OrderResponse) => (order.orderItems ?? []).reduce((sum, item) => sum + item.quantity, 0);
export const itemsOf = (order: OrderResponse) => count(items(order), "item");

/** For so many minutes the store has been cooking. */
export const cookingFor = ({ preparingAt, createdAt }: OrderResponse, now: number) =>
  Math.max(0, Math.floor((now - Date.parse(preparingAt ?? createdAt)) / 60_000));

const minutes = (seconds: number) => Math.max(1, Math.round(seconds / 60));
/** "1.4 km · 6 min" */
export const wayText = (way: Way | null) =>
  way
    ? `${way.meters < 1000 ? `${Math.round(way.meters / 10) * 10} m` : `${(way.meters / 1000).toFixed(1)} km`} · ${minutes(way.seconds)} min`
    : "--";
/** "14:35" */
export function arrivalText(way: Way | null) {
  if (!way) return "--";
  const at = new Date(way.at + way.seconds * 1000);
  return `${String(at.getHours()).padStart(2, "0")}:${String(at.getMinutes()).padStart(2, "0")}`;
}

/** What matters most at this moment, in a few words for the small panel. */
export function stageHint(order: OrderResponse, way: Way | null, now: number): { label: string; tone: Tone } {
  if (isWorking(order)) return { label: "Updating…", tone: "gray" };
  const stage = stageOf(order);
  const tone = STAGE_TONES[stage];
  if (stage === "DRIVER_ASSIGNED") return { label: `Cooking for ${cookingFor(order, now)} min`, tone };
  if (stage === "READY") return { label: `Pick up ${itemsOf(order)}`, tone };
  if (stage === "PICKED_UP") return { label: way ? `Arrive at ${arrivalText(way)}` : "On the way", tone };
  return { label: isCash(order) ? `Collect ${vnd(order.totalAmount)}` : "Already paid", tone };
}

/** Notes that a customer is likely to pay with: the next round sums above the total. */
export const likelyNotes = (total: number) =>
  [...new Set([10_000, 50_000, 100_000, 500_000].map((note) => Math.ceil(total / note) * note))].filter(
    (sum) => sum > total,
  );
