import assert from "node:assert/strict";
import test from "node:test";
import { saveCategoryBatch } from "../../../features/menu/categoryBatch";
test("category batch awaits independent rows, preserves partial success and strips temporary keys", async () => {
  const calls: unknown[] = [];
  const result = await saveCategoryBatch([{ key: "local", name: "Mới", displayOrder: 0 }, { key: "12", id: 12, name: "Lỗi" }], {
    create: async data => { calls.push(data); return { ...data, id: 42 }; }, update: async () => { throw new Error("409"); },
  }, () => {});
  assert.deepEqual(calls, [{ name: "Mới", displayOrder: 0 }]);
  assert.equal(result[0]?.saved?.id, 42); assert.ok(result[1]?.error);
  assert.equal(result[1]?.saved, undefined);
});
test("identity guard prevents remaining batch requests after session changes", async () => {
  let current = true; let writes = 0;
  const result = await saveCategoryBatch([{ key: "a", name: "A" }, { key: "b", name: "B" }], { create: async data => { writes++; current = false; return { id: 1, ...data }; }, update: async () => { throw Error(); } }, () => { if (!current) throw Error("Canceled"); });
  assert.equal(writes, 1); assert.ok(result[1]?.error);
});
