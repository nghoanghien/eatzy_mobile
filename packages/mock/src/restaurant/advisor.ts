import type { HttpRequest } from "@repo/types/restaurant-contract/contracts";
import { isRecord, RestaurantApiError } from "@repo/types/restaurant-contract/errors";
import { SAMPLE_DISHES } from "./sample";

const BASE = "/api/v1/ai/advisor";
const STATUSES = ["ACCEPTED", "REJECTED", "APPLIED"];
const dishName = (at: number) => SAMPLE_DISHES.find((dish) => dish.at === at)!.name;

const ACTIONS = [
  {
    key: "purchase:1",
    category: "PURCHASING",
    priority: 1,
    title: "Order more Sườn cốt lết before 16:00",
    detail: "About 0.4 days are left. If you do not order today, Cơm tấm sườn bì chả may run out by noon tomorrow.",
    suggestions: ["Order 12,000 g from Thịt sạch Minh Phú", "About 1.620.000đ"],
    checks: ["Count the fridge again, the number here may be off"],
  },
  {
    key: "review:SAUCE_SPILL",
    category: "REVIEW",
    priority: 2,
    title: "More complaints about spilled sauce than usual",
    detail: "7 of the last 38 reviews mention spilled sauce, three times as many as before.",
    suggestions: [
      "Check the new batch of boxes: do the lids fit?",
      "Pack the sauce in a small box of its own",
      "Add a seal when you pack",
    ],
    checks: ["Did the boxes come from a new supplier lately?"],
  },
  {
    key: "hours:sun",
    category: "HOURS",
    priority: 3,
    title: "Try opening at noon on Sunday",
    detail: "About 210 visits a week come while you are closed, an estimated 18 missed orders.",
    suggestions: ["Open 10:00–14:00 for two weeks and measure again"],
  },
  {
    key: "menu:14",
    category: "MENU",
    priority: 4,
    title: "Move Gà sốt cay to the top of the menu",
    detail: "It earns 35.200đ a portion, but few people order it.",
  },
];

function briefingOf(owner: number, asOf: string) {
  const dish = (at: number) => ({ dish_id: owner * 100 + at, name: dishName(at) });
  const item = (at: number) => owner * 1000 + at;
  return {
    restaurant_id: owner,
    restaurant_name: `Bếp Mẫu ${owner === 1 ? "A" : "B"}`,
    as_of: asOf,
    generated_at: `${asOf}T06:05:00+07:00`,
    headline: "About 18% busier today, order ribs before 16:00 first",
    weather: "Showers in the afternoon, 25–31°C",
    narration:
      "Rain in the afternoon usually brings more delivery orders. Cơm tấm sườn bì chả sells best, but the ribs only last until noon, so order more before 16:00.",
    prep: [
      { ...dish(11), q10: 31, q50: 42, q90: 55, recommended_qty: 47, baseline_qty: 40, exp_profit_gain: 86000 },
      { ...dish(12), q10: 18, q50: 25, q90: 34, recommended_qty: 28, baseline_qty: 30, exp_profit_gain: 24000 },
      { ...dish(13), q10: 14, q50: 21, q90: 29, recommended_qty: 23, baseline_qty: 24, exp_profit_gain: 12000 },
      { ...dish(14), q10: 6, q50: 11, q90: 17, recommended_qty: 13, baseline_qty: 18, exp_profit_gain: 41000 },
      { ...dish(21), q10: 22, q50: 34, q90: 48, recommended_qty: null, baseline_qty: null, exp_profit_gain: null },
    ],
    actions: ACTIONS,
    purchasing: [
      {
        ingredient_id: item(1),
        name: "Sườn cốt lết",
        unit: "g",
        on_hand: 1800,
        daily_need: 8900,
        days_left: 0.2,
        supplier: "Thịt sạch Minh Phú",
        lead_time_days: 1,
        order_cutoff: "16:00",
        suggest_order_qty: 12000,
        est_cost: 1620000,
        urgent: true,
        overstock_risk: false,
      },
      {
        ingredient_id: item(10),
        name: "Hộp giấy 2 ngăn",
        unit: "cái",
        on_hand: 0,
        daily_need: 55,
        days_left: 0,
        supplier: "Tạp hóa sỉ Hòa Bình",
        lead_time_days: 2,
        order_cutoff: "18:30",
        suggest_order_qty: 200,
        est_cost: 300000,
        urgent: true,
        overstock_risk: false,
      },
      {
        ingredient_id: item(6),
        name: "Rau thơm các loại",
        unit: "g",
        on_hand: 620,
        daily_need: 480,
        days_left: 1.3,
        supplier: "Rau sạch Củ Chi",
        lead_time_days: 1,
        order_cutoff: "20:00",
        suggest_order_qty: 1000,
        est_cost: 38000,
        urgent: false,
        overstock_risk: false,
      },
      {
        ingredient_id: item(4),
        name: "Gạo tấm",
        unit: "g",
        on_hand: 46000,
        daily_need: 2100,
        days_left: 21.9,
        supplier: "Tạp hóa sỉ Hòa Bình",
        lead_time_days: 2,
        order_cutoff: "18:30",
        suggest_order_qty: 0,
        est_cost: 0,
        urgent: false,
        overstock_risk: true,
      },
    ],
    reviews: {
      summary: {
        n: 126,
        avg_rating: 4.31,
        with_text: 88,
        reply_rate: 0.64,
        top_issues: [
          ["SAUCE_SPILL", 7],
          ["LATE", 5],
        ],
      },
      alerts: [
        {
          code: "SAUCE_SPILL",
          label: "Spilled sauce, leaking boxes",
          severity: "high",
          recent_rate: 0.184,
          baseline_rate: 0.061,
          n_mentions: 7,
          n_recent: 38,
          first_seen: asOf,
          actions: ACTIONS[1]!.suggestions,
          checks: ACTIONS[1]!.checks,
          z: 3.1,
        },
      ],
      drafts: [
        {
          review_id: owner * 10_000 + 2,
          rating: 2,
          comment: "Đồ ăn ngon nhưng sốt đổ hết ra túi, mở ra rất dơ.",
          issues: ["SAUCE_SPILL"],
          tone: "apologetic",
          draft:
            "Quán xin lỗi vì phần sốt bị đổ. Quán đã đổi sang đóng sốt trong hộp riêng và dán kín nắp. Cảm ơn bạn đã báo để quán làm tốt hơn.",
          checks: { no_compensation_promise: true, length_ok: true },
        },
        {
          review_id: owner * 10_000 + 3,
          rating: 3,
          comment: "Giao hơi lâu vào giờ trưa.",
          issues: ["LATE"],
          tone: "apologetic",
          draft:
            "Cảm ơn bạn đã góp ý. Giờ trưa quán đông nên ra món chậm, quán đang chuẩn bị sẵn nhiều hơn để giao sớm hơn.",
          checks: { no_compensation_promise: true, length_ok: true },
        },
      ],
    },
    pricing: [
      {
        ...dish(21),
        discount_pct: 10,
        delta_profit: 62000,
        delta_profit_worst: 18000,
        epsilon: -2.1,
        ci: [-2.8, -1.4],
        date: asOf,
      },
    ],
    menu: {
      thresholds: { popularity: 0.12, avg_cm: 25400 },
      items: [
        {
          ...dish(11),
          qty: 1124,
          mix: 0.31,
          contribution_margin: 19800,
          cls: "Plowhorse",
          tip: "Sells well but earns little: lower its cost, or raise the price a little",
        },
        {
          ...dish(12),
          qty: 742,
          mix: 0.2,
          contribution_margin: 29600,
          cls: "Star",
          tip: "Keep the quality, and give it a prominent place",
        },
        {
          ...dish(13),
          qty: 588,
          mix: 0.16,
          contribution_margin: 36000,
          cls: "Star",
          tip: "Keep the quality, and give it a prominent place",
        },
        {
          ...dish(21),
          qty: 560,
          mix: 0.15,
          contribution_margin: 23100,
          cls: "Plowhorse",
          tip: "Sells well but earns little: put it in a combo",
        },
        {
          ...dish(14),
          qty: 214,
          mix: 0.06,
          contribution_margin: 35200,
          cls: "Puzzle",
          tip: "Earns well but few order it: move it to the top of the menu, or put it in a combo",
        },
        {
          ...dish(2),
          qty: 96,
          mix: 0.03,
          contribution_margin: 17000,
          cls: "Dog",
          tip: "Earns little and few order it: think about dropping or replacing it",
        },
      ],
    },
    combos: [
      { items: [dishName(11), dishName(21)], support: 0.09, confidence: 0.34, lift: 1.72 },
      { items: [dishName(14), dishName(22)], support: 0.02, confidence: 0.28, lift: 1.41 },
    ],
    hours: {
      missed: [
        { dow: 6, hour: 11, views_per_week: 124, est_orders_per_week: 10.8, est_profit_per_week: 286000 },
        { dow: 6, hour: 12, views_per_week: 86, est_orders_per_week: 7.4, est_profit_per_week: 197000 },
        { dow: 4, hour: 22, views_per_week: 48, est_orders_per_week: 3.9, est_profit_per_week: 102000 },
      ],
      low_hours: [{ hour: 16, avg_gross_profit: 21000, staff_cost_per_hour: 64000 }],
      assumptions: "Missed demand = visits while closed × the share of visits that order at that time when open.",
    },
    variance: [{ ingredient_id: item(1), name: "Sườn cốt lết", avg_rate_last2: 0.09, baseline_rate: 0.03 }],
    data_notes: ["Cơm chay has no cost yet, so 35% of its price is used."],
  };
}

const ANSWERS = [
  {
    asks: /prepare|portion|forecast|sell/i,
    intent: "forecast",
    tool: "demand_forecast",
    text: "Prepare today:\n- **Cơm tấm sườn bì chả**: 47 portions [demand_forecast]\n- **Bún thịt nướng**: 28 portions\n- **Phở bò tái**: 23 portions\nIt rains in the afternoon, which usually brings more orders.",
  },
  {
    asks: /complain|review|customer/i,
    intent: "reviews",
    tool: "review_alerts",
    text: "Customers mention **spilled sauce** the most (7 of the last 38 reviews) [review_alerts], then late deliveries at noon (5 times). Pack the sauce on its own and seal the lid first.",
  },
  {
    asks: /ingredient|stock|run(ning)? out|buy/i,
    intent: "inventory",
    tool: "inventory_plan",
    text: "Order these two now:\n- Sườn cốt lết: 1,800 g left, about 0.2 days [inventory_plan]\n- Hộp giấy 2 ngăn: none left",
  },
];
const OTHER_ANSWER = {
  intent: "metrics",
  tool: "revenue_orders",
  text: "This week you have 312 orders and 18.640.000đ of revenue, 7% more than last week [revenue_orders]. The best thing to do now is to buy more ribs, so that your best seller does not run out.",
};

/** The advice service: plain JSON, and always for the store of the token. */
export class MockAdvisor {
  private stored = new Map<number, { id: number; action_key: string; title: string; status: string }[]>();
  constructor(private readonly now: () => number) {}

  private today() {
    const date = new Date(this.now());
    return [date.getFullYear(), date.getMonth() + 1, date.getDate()].map((n) => String(n).padStart(2, "0")).join("-");
  }

  private of(owner: number) {
    let rows = this.stored.get(owner);
    if (!rows) {
      rows = ACTIONS.map(({ key, title }, i) => ({
        id: owner * 100 + i + 1,
        action_key: `${this.today()}:${key}`,
        title,
        status: "PROPOSED",
      }));
      this.stored.set(owner, rows);
    }
    return rows;
  }

  handle(request: HttpRequest, path: string, owner: number): { body: unknown } | undefined {
    if (!path.startsWith(`${BASE}/`)) return undefined;
    const { method, body } = request;
    const what = `${method} ${path.slice(BASE.length)}`;
    if (what === "GET /status") return { body: { ok: true, today: this.today(), llm: true } };
    if (what === "GET /briefing") return { body: briefingOf(owner, this.today()) };
    if (what === "GET /actions") return { body: this.of(owner) };
    const decision = /^POST \/actions\/([1-9]\d*)\/decision$/.exec(what);
    if (decision) {
      const row = this.of(owner).find(({ id }) => id === Number(decision[1]));
      if (!row) throw new RestaurantApiError("This advice does not exist", 404);
      if (!isRecord(body) || !STATUSES.includes(String(body.status)))
        throw new RestaurantApiError("The status is not valid", 422);
      row.status = String(body.status);
      return { body: { id: row.id, status: row.status } };
    }
    if (what === "POST /chat" || what === "POST /chat/llm") {
      if (!isRecord(body) || typeof body.message !== "string" || !body.message.trim() || body.message.length > 1000)
        throw new RestaurantApiError("The question is not valid", 422);
      const { message, mode } = body;
      const answer = ANSWERS.find(({ asks }) => asks.test(message)) ?? OTHER_ANSWER;
      if (what === "POST /chat")
        return { body: { answer: answer.text, intent: answer.intent, sources: [answer.intent] } };
      if (mode !== "single" && mode !== "multi") throw new RestaurantApiError("The way to answer is not valid", 422);
      return {
        body: {
          answer: answer.text,
          mode,
          agents: mode === "multi" ? ["demand_ops", "review"] : [],
          tools: [{ tool: answer.tool, args: {} }],
          fallback: false,
          critic: { final_ok: true, numbers_checked: 3, rounds: 1, redacted: 0 },
        },
      };
    }
    return undefined;
  }
}
