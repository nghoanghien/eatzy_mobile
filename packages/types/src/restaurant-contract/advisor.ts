import type { Decoder } from "./contracts";
import { RestaurantApiError } from "./errors";
import { integer, list, numeric, record, text } from "./schema";

// The advisor answers with plain JSON, and leaves a part out when it has nothing to say about it. Its texts are meant
// for the owner and shown as they are.

export type AdviceArea = "REVIEW" | "INVENTORY" | "PURCHASING" | "PRICING" | "HOURS" | "MENU";
export interface Advice {
  key: string;
  category: AdviceArea | (string & {});
  title: string;
  detail: string;
  suggestions: string[];
  checks: string[];
}

export interface PrepItem {
  dishId: number;
  name: string;
  /** Sales are between these two on 8 of 10 days. */
  low: number;
  likely: number;
  high: number;
  recommended: number | null;
  /** What the store would have made by habit. */
  usual: number | null;
  profitGain: number | null;
}

export interface PurchaseItem {
  ingredientId: number;
  name: string;
  unit: string;
  onHand: number;
  dailyNeed: number;
  daysLeft: number | null;
  supplier: string | null;
  leadTimeDays: number;
  orderCutoff: string | null;
  suggestedQty: number;
  cost: number;
  isUrgent: boolean;
  isTooMuch: boolean;
}

export interface ReviewAlert {
  code: string;
  label: string;
  severity: string;
  recentRate: number;
  usualRate: number;
  mentions: number;
  recentReviews: number;
  actions: string[];
  checks: string[];
}

export interface ReplyDraft {
  reviewId: number;
  rating: number;
  comment: string;
  draft: string;
}

export interface PriceIdea {
  dishId: number;
  name: string;
  discountPct: number;
  profit: number;
  worstProfit: number;
  date: string;
}

export type MenuClass = "Star" | "Plowhorse" | "Puzzle" | "Dog";
export interface MenuItemInsight {
  dishId: number;
  name: string;
  qty: number;
  share: number;
  margin: number;
  kind: MenuClass | (string & {});
  tip: string;
}

export interface Combo {
  items: string[];
  confidence: number;
  lift: number;
}

export interface MissedHour {
  /** 0 is Monday. */
  day: number;
  hour: number;
  viewsPerWeek: number;
  ordersPerWeek: number;
  profitPerWeek: number;
}

export interface QuietHour {
  hour: number;
  profit: number;
  staffCost: number;
}

export interface UsageDrift {
  ingredientId: number;
  name: string;
  recentRate: number;
  usualRate: number;
}

export interface Briefing {
  asOf: string;
  headline: string;
  weather: string | null;
  narration: string;
  prep: PrepItem[];
  actions: Advice[];
  purchasing: PurchaseItem[];
  reviews: {
    count: number;
    rating: number | null;
    replyRate: number | null;
    alerts: ReviewAlert[];
    drafts: ReplyDraft[];
  };
  prices: PriceIdea[];
  menu: MenuItemInsight[];
  combos: Combo[];
  missedHours: MissedHour[];
  quietHours: QuietHour[];
  hoursNote: string;
  drifts: UsageDrift[];
  notes: string[];
}

export type Decision = "ACCEPTED" | "REJECTED" | "APPLIED";
export interface StoredAdvice {
  id: number;
  /** `<day of the briefing>:<key of the advice>` */
  key: string;
  status: string;
}

export interface ChatAnswer {
  text: string;
  /** Names of the tools or tables it was read from. */
  sources: string[];
  agents: string[];
  /** How many numbers were compared with the data of the store. */
  checkedNumbers: number;
  /** Numbers that could not be found again were left out. */
  isRedacted: boolean;
  /** The model failed, so the fixed rules answered. */
  isFallback: boolean;
}
export type ChatMode = "rule" | "single" | "multi";
export const LONGEST_QUESTION = 1000;

const isNone = (value: unknown): value is null | undefined => value === null || value === undefined;
const words = (value: unknown) => (isNone(value) ? "" : text(value));
const maybeWords = (value: unknown) => (isNone(value) || value === "" ? null : text(value));
const amount = (value: unknown) => (isNone(value) ? 0 : numeric(value));
const maybe = (value: unknown) => (isNone(value) ? null : numeric(value));
const part = (value: unknown) => (isNone(value) ? {} : record(value));
const rows = <T>(value: unknown, decode: (row: Record<string, unknown>) => T): T[] =>
  isNone(value) ? [] : list(value).map((row) => decode(record(row)));
const lines = (value: unknown) => (isNone(value) ? [] : list(value).filter((line) => typeof line === "string"));

export const decodeBriefing: Decoder<Briefing> = (value) => {
  const data = record(value);
  const reviews = part(data.reviews);
  const summary = part(reviews.summary);
  const hours = part(data.hours);
  return {
    asOf: text(data.as_of).slice(0, 10),
    headline: words(data.headline),
    weather: maybeWords(data.weather),
    narration: words(data.narration),
    prep: rows(data.prep, (row) => ({
      dishId: integer(row.dish_id, 1),
      name: words(row.name),
      low: amount(row.q10),
      likely: amount(row.q50),
      high: amount(row.q90),
      recommended: maybe(row.recommended_qty),
      usual: maybe(row.baseline_qty),
      profitGain: maybe(row.exp_profit_gain),
    })),
    actions: rows(data.actions, (row) => ({
      key: text(row.key),
      category: words(row.category),
      title: words(row.title),
      detail: words(row.detail),
      suggestions: lines(row.suggestions),
      checks: lines(row.checks),
    })),
    purchasing: rows(data.purchasing, (row) => ({
      ingredientId: integer(row.ingredient_id, 1),
      name: words(row.name),
      unit: words(row.unit),
      onHand: amount(row.on_hand),
      dailyNeed: amount(row.daily_need),
      daysLeft: maybe(row.days_left),
      supplier: maybeWords(row.supplier),
      leadTimeDays: amount(row.lead_time_days),
      orderCutoff: maybeWords(row.order_cutoff),
      suggestedQty: amount(row.suggest_order_qty),
      cost: amount(row.est_cost),
      isUrgent: row.urgent === true,
      isTooMuch: row.overstock_risk === true,
    })),
    reviews: {
      count: amount(summary.n),
      rating: maybe(summary.avg_rating),
      replyRate: maybe(summary.reply_rate),
      alerts: rows(reviews.alerts, (row) => ({
        code: words(row.code),
        label: words(row.label),
        severity: words(row.severity),
        recentRate: amount(row.recent_rate),
        usualRate: amount(row.baseline_rate),
        mentions: amount(row.n_mentions),
        recentReviews: amount(row.n_recent),
        actions: lines(row.actions),
        checks: lines(row.checks ?? row.check),
      })),
      drafts: rows(reviews.drafts, (row) => ({
        reviewId: integer(row.review_id, 1),
        rating: amount(row.rating),
        comment: words(row.comment),
        draft: words(row.draft),
      })),
    },
    prices: rows(data.pricing, (row) => ({
      dishId: integer(row.dish_id, 1),
      name: words(row.name),
      discountPct: amount(row.discount_pct),
      profit: amount(row.delta_profit),
      worstProfit: amount(row.delta_profit_worst),
      date: words(row.date).slice(0, 10),
    })),
    menu: rows(part(data.menu).items, (row) => ({
      dishId: integer(row.dish_id, 1),
      name: words(row.name),
      qty: amount(row.qty),
      share: amount(row.mix),
      margin: amount(row.contribution_margin),
      kind: words(row.cls),
      tip: words(row.tip),
    })),
    combos: rows(data.combos, (row) => ({
      items: lines(row.items),
      confidence: amount(row.confidence),
      lift: amount(row.lift),
    })),
    missedHours: rows(hours.missed, (row) => ({
      day: amount(row.dow),
      hour: amount(row.hour),
      viewsPerWeek: amount(row.views_per_week),
      ordersPerWeek: amount(row.est_orders_per_week),
      profitPerWeek: amount(row.est_profit_per_week),
    })),
    quietHours: rows(hours.low_hours, (row) => ({
      hour: amount(row.hour),
      profit: amount(row.avg_gross_profit),
      staffCost: amount(row.staff_cost_per_hour),
    })),
    hoursNote: words(hours.assumptions),
    drifts: rows(data.variance, (row) => ({
      ingredientId: integer(row.ingredient_id, 1),
      name: words(row.name),
      recentRate: amount(row.avg_rate_last2),
      usualRate: amount(row.baseline_rate),
    })),
    notes: lines(data.data_notes),
  };
};

export const decodeStoredAdvice: Decoder<StoredAdvice[]> = (value) =>
  list(value).map((entry) => {
    const row = record(entry);
    return { id: integer(row.id, 1), key: text(row.action_key), status: words(row.status) };
  });

export const decodeAdvisorStatus: Decoder<{ hasModel: boolean }> = (value) => ({
  hasModel: record(value).llm === true,
});

/** Without the names of the tools in brackets, which are listed apart, and without the marks of markdown. */
export const tidyAnswer = (answer: string) =>
  answer
    .replace(/ ?\[[a-z_]+\]/g, "")
    .replace(/\*\*/g, "")
    .replace(/^#+\s*/gm, "")
    .replace(/^\s*[*-]\s+/gm, "• ")
    .trim();

export const decodeChatAnswer: Decoder<ChatAnswer> = (value) => {
  const row = record(value);
  const critic = part(row.critic);
  const tools = rows(row.tools, ({ tool }) => words(tool));
  return {
    text: tidyAnswer(text(row.answer)),
    sources: [...new Set([...lines(row.sources), ...tools])],
    agents: lines(row.agents),
    checkedNumbers: typeof critic.numbers_checked === "number" ? critic.numbers_checked : 0,
    isRedacted: !!critic.redacted,
    isFallback: row.fallback === true,
  };
};

export function question(message: string): string {
  const wanted = message.trim();
  if (!wanted) throw new RestaurantApiError("Type a question first.", 400);
  if (wanted.length > LONGEST_QUESTION)
    throw new RestaurantApiError(`A question has at most ${LONGEST_QUESTION} letters.`, 400);
  return wanted;
}
