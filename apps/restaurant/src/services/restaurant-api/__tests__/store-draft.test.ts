import assert from "node:assert/strict";
import test from "node:test";
import { createFixtures } from "../../../mocks/fixtures";
import {
  draftFromStore,
  storeDraftDirty,
  storeDraftPatch,
  newStoreWeek,
} from "../../../features/store/draft";
import { DraftExitGuard } from "../../../features/store/exitGuard";
test("store drafts emit only changed fields and keep malformed/raw schedule untouched on unrelated edits", () => {
  const base = createFixtures().restaurants[1]!,
    draft = draftFromStore(base);
  assert.equal(storeDraftDirty(base, draft), false);
  draft.name = "Quán mới";
  assert.deepEqual(storeDraftPatch(base, draft), { name: "Quán mới" });
  draft.latitude = "0";
  draft.longitude = "0";
  assert.deepEqual(storeDraftPatch(base, draft), {
    name: "Quán mới",
    latitude: 0,
    longitude: 0,
  });
  draft.days = newStoreWeek();
  const patch = storeDraftPatch(base, draft);
  assert.equal(typeof patch.schedule, "string");
  assert.equal("owner" in patch, false);
  assert.equal("status" in patch, false);
  draft.latitude = "";
  assert.throws(() => storeDraftPatch(base, draft));
});
test("valid schedule formatting is retained byte-for-byte unless user edits hours", () => {
  const base = createFixtures().restaurants[0]!,
    draft = draftFromStore(base);
  draft.description = "Chỉ sửa mô tả";
  assert.deepEqual(storeDraftPatch(base, draft), {
    description: "Chỉ sửa mô tả",
  });
  draft.days![0]!.isOpen = false;
  assert.ok(storeDraftPatch(base, draft).schedule?.includes('"isOpen":false'));
});
test("exit guard retains drafts on cancel, blocks pending and cannot dispatch a stale account action", () => {
  let current = true,
    exits = 0;
  const guard = new DraftExitGuard(() => current);
  assert.equal(
    guard.request(() => exits++, true, false),
    "confirm",
  );
  guard.cancel();
  assert.equal(guard.discard(false), false);
  assert.equal(
    guard.request(() => exits++, true, true),
    "ignored",
  );
  assert.equal(exits, 0);
  guard.request(() => exits++, true, false);
  current = false;
  assert.equal(guard.discard(false), false);
  assert.equal(exits, 0);
  current = true;
  guard.request(() => exits++, true, false);
  assert.equal(guard.discard(false), true);
  assert.equal(guard.discard(false), false);
  assert.equal(exits, 1);
});
