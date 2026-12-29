import assert from "node:assert/strict";
import test from "node:test";
import { RestaurantMockServer } from "../../../mocks/server";
import { createMockTransport } from "../../../mocks/transport";
import { LONGEST_QUESTION, decodeBriefing, decodeChatAnswer, tidyAnswer } from "../advisor";
import { createRestaurantApi } from "../api";
import { RestaurantApiError } from "../errors";
import { RestaurantSession } from "../session";

const A = { username: "restaurant.a@example.test", password: "eatzy123" };

async function signedIn() {
  const server = new RestaurantMockServer(() => Date.parse("2026-12-26T04:00:00Z"));
  server.reset({ hasFullMenu: true });
  const session = new RestaurantSession(createMockTransport(server));
  await session.login(A);
  return createRestaurantApi(session);
}

test("advisor: a decision belongs to the advice of this briefing", async () => {
  const { advisor } = await signedIn();
  const briefing = await advisor.briefing();
  assert.ok(briefing.actions.length > 0);
  const stored = await advisor.stored();
  const row = stored.find(({ key }) => key === `${briefing.asOf}:${briefing.actions[0]!.key}`);
  assert.equal(row?.status, "PROPOSED");
  await advisor.decide(row!.id, "APPLIED");
  assert.equal((await advisor.stored()).find(({ id }) => id === row!.id)?.status, "APPLIED");
  await assert.rejects(advisor.decide(999_999, "APPLIED"), RestaurantApiError);
});

test("advisor: every way to ask is answered, and no empty or endless question is sent", async () => {
  const { advisor } = await signedIn();
  assert.equal((await advisor.status()).hasModel, true);
  for (const mode of ["rule", "single", "multi"] as const)
    assert.ok((await advisor.ask("Which ingredients are running out?", mode)).text.length > 0);
  await assert.rejects(advisor.ask("   ", "rule"), RestaurantApiError);
  await assert.rejects(advisor.ask("a".repeat(LONGEST_QUESTION + 1), "single"), RestaurantApiError);
});

test("advisor: a briefing with parts left out is still one", () => {
  const briefing = decodeBriefing({ as_of: "2026-12-26T00:00:00", headline: "Xin chào", reviews: null });
  assert.equal(briefing.asOf, "2026-12-26");
  assert.deepEqual([briefing.prep, briefing.actions, briefing.menu, briefing.missedHours], [[], [], [], []]);
  assert.deepEqual(briefing.reviews, { count: 0, rating: null, replyRate: null, alerts: [], drafts: [] });
});

test("advisor: answers lose their markdown and the names of the tools", () => {
  assert.equal(
    tidyAnswer("## Hôm nay\n**Sườn** sắp hết [inventory_plan]\n- Đặt thêm"),
    "Hôm nay\nSườn sắp hết\n• Đặt thêm",
  );
  const answer = decodeChatAnswer({
    answer: "Ổn [revenue_orders]",
    sources: ["revenue_orders"],
    tools: [{ tool: "revenue_orders" }, { tool: "menu_matrix" }],
    critic: { numbers_checked: 3, redacted: 0 },
  });
  assert.equal(answer.text, "Ổn");
  assert.deepEqual(answer.sources, ["revenue_orders", "menu_matrix"]);
  assert.equal(answer.checkedNumbers, 3);
});

test("reviews: an answer of the advisor is sent as one", async () => {
  const { reviews } = await signedIn();
  const { result } = await reviews.mine();
  const open = result.find(({ reply }) => !reply) ?? result[0]!;
  assert.equal((await reviews.reply(open.id, "Cảm ơn bạn", true)).reply, "Cảm ơn bạn");
});
