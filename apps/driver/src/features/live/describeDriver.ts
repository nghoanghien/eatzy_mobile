import { vnd } from "@repo/app-ui/format";
import type { LiveCard, News } from "@repo/app-ui/order-live";
import type { OrderResponse } from "@repo/types";
import { STAGES, netEarningOf, sortOut, stageOf, type Stage } from "@/features/orders/driverOrder";

export interface DriverState {
  isOnline: boolean;
  orders: OrderResponse[];
  /** Percent of the delivery fee that the platform keeps. */
  commissionRate: number;
  /** The order that was being driven the last time and is not any more: how it ended. */
  ended?: OrderResponse | null;
}

const GREEN = "#A3E635";
const AMBER = "#FBBF24";
const HOME = "eatzy-driver://home";
const SHORT: Record<Stage, string> = {
  DRIVER_ASSIGNED: "To store",
  READY: "Pick up",
  PICKED_UP: "Deliver",
  ARRIVED: "Arrived",
};
const urlOf = (id: number) => `${HOME}?order=${id}`;
const wayOf = ({ distance }: OrderResponse) => (distance ? ` · ${distance.toFixed(1)} km` : "");

function cardOf({ isOnline, orders, commissionRate }: DriverState): LiveCard | null {
  const { active, offer } = sortOut(orders);
  if (active) {
    const stage = stageOf(active);
    const { title, goesTo, done } = STAGES[stage];
    const isToStore = goesTo === "store";
    return {
      title: isToStore ? active.restaurant.name : active.customer.name,
      status: title,
      detail: (isToStore ? active.restaurant.address : active.deliveryAddress) || `Order #${active.id}`,
      short: SHORT[stage],
      icon: stage === "ARRIVED" ? "house.fill" : isToStore ? "bag.fill" : "scooter",
      step: done,
      steps: 3,
      tint: GREEN,
      url: urlOf(active.id),
    };
  }
  if (!isOnline) return null;
  if (offer) {
    const endsAt = offer.driverOfferExpiresAt ? Date.parse(offer.driverOfferExpiresAt) : NaN;
    return {
      title: offer.restaurant.name,
      status: "New delivery offer",
      detail: `You earn ${vnd(netEarningOf(offer, commissionRate))}${wayOf(offer)}`,
      short: "Offer",
      icon: "bell.fill",
      step: 0,
      steps: 0,
      tint: AMBER,
      ...(Number.isFinite(endsAt) ? { endsAt } : {}),
      url: urlOf(offer.id),
    };
  }
  return {
    title: "Eatzy Driver",
    status: "You are online",
    detail: "Waiting for orders near you",
    short: "Online",
    icon: "scooter",
    step: 0,
    steps: 0,
    tint: GREEN,
    url: HOME,
  };
}

export function describeDriver(before: DriverState | null, now: DriverState): { card: LiveCard | null; news: News[] } {
  const card = cardOf(now);
  if (!before) return { card, news: [] };
  const news: News[] = [];
  const { active, offer } = sortOut(now.orders);
  const last = sortOut(before.orders);
  if (offer && offer.id !== last.offer?.id)
    news.push({
      id: `offer-${offer.id}`,
      title: "New delivery offer",
      body: `${offer.restaurant.name} · you earn ${vnd(netEarningOf(offer, now.commissionRate))}${wayOf(offer)}`,
      url: urlOf(offer.id),
    });
  if (active?.orderStatus === "READY" && last.active?.id === active.id && last.active.orderStatus !== "READY")
    news.push({
      id: `order-${active.id}`,
      title: "Order is ready",
      body: `Pick it up at ${active.restaurant.name}.`,
      url: urlOf(active.id),
    });
  if (now.ended?.orderStatus === "CANCELLED")
    news.push({
      id: `order-${now.ended.id}`,
      title: "Order cancelled",
      body: `The order from ${now.ended.restaurant.name} was cancelled.`,
      url: HOME,
    });
  return { card, news };
}
