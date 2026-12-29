import assert from "node:assert/strict";
import { test } from "node:test";
import type { LiveCard, LiveOrderPhone } from "../../../modules/live-order";
import { makeFollower, type LiveRole } from "../follower";

const cardOf = (status: string) => ({ status }) as LiveCard;

/** One status, or none; every change is news. */
function setUp(statuses: (string | null | Error)[], options: { canShow?: () => boolean; isWanted?: boolean } = {}) {
  const calls: string[] = [];
  const phone: LiveOrderPhone = {
    notify: async ({ title }) => void calls.push(`notify ${title}`),
    show: async (_, { status }) => {
      calls.push(`show ${status}`);
      return options.canShow?.() ?? true;
    },
    end: async (card) => void calls.push(`end ${card?.status ?? "now"}`),
    setFollowing: (isFollowing) => void calls.push(`following ${isFollowing}`),
  };
  let last: string | null | Error = null;
  const role: LiveRole<{ status: string | null }> = {
    app: "test",
    read: async () => {
      if (statuses.length) last = statuses.shift()!;
      if (last instanceof Error) throw last;
      return { status: last };
    },
    describe: (before, { status }) => ({
      card: status ? cardOf(status) : null,
      news: before && status && before.status !== status ? [{ id: "1", title: status, body: "", url: "" }] : [],
    }),
  };
  const follower = makeFollower(role, phone, { isNewsWanted: () => options.isWanted ?? true });
  return { calls, follower };
}

test("the first look shows the card without telling news", async () => {
  const { calls, follower } = setUp(["cooking"]);
  await follower.check();
  assert.deepEqual(calls, ["following true", "show cooking"]);
});

test("a change is told once, and the same state not again", async () => {
  const { calls, follower } = setUp(["cooking", "on the way", "on the way"]);
  for (let i = 0; i < 3; i++) await follower.check();
  assert.deepEqual(calls.slice(2), ["notify on the way", "show on the way"]);
});

test("at the end the last state stays for a while and the app may rest", async () => {
  const { calls, follower } = setUp(["delivered", null, null]);
  for (let i = 0; i < 3; i++) await follower.check();
  assert.deepEqual(calls.slice(2), ["following false", "end delivered"]);
});

test("a card that could not be put up is tried again", async () => {
  let isInFront = false;
  const { calls, follower } = setUp(["cooking", "cooking", "cooking"], { canShow: () => isInFront });
  await follower.check();
  isInFront = true;
  await follower.check();
  await follower.check();
  assert.equal(calls.filter((call) => call === "show cooking").length, 2);
});

test("news is not lost while the server does not answer", async () => {
  const { calls, follower } = setUp(["cooking", new Error("offline"), "on the way"]);
  for (let i = 0; i < 3; i++) await follower.check();
  assert.deepEqual(calls.slice(2), ["notify on the way", "show on the way"]);
});

test("without a wish for news only the card changes", async () => {
  const { calls, follower } = setUp(["cooking", "on the way"], { isWanted: false });
  await follower.check();
  await follower.check();
  assert.deepEqual(calls.slice(2), ["show on the way"]);
});

test("a call in the middle of a look leads to one more look", async () => {
  const { calls, follower } = setUp(["cooking", "on the way"]);
  await Promise.all([follower.check(), follower.check(), follower.check()]);
  assert.deepEqual(
    calls.filter((call) => call.startsWith("show")),
    ["show cooking", "show on the way"],
  );
});

test("signing out takes everything away, also in the middle of a look", async () => {
  const { calls, follower } = setUp(["cooking"]);
  const looking = follower.check();
  follower.stop();
  await looking;
  await follower.check();
  assert.ok(!calls.includes("show cooking"));
  assert.ok(calls.includes("end now"));
});
