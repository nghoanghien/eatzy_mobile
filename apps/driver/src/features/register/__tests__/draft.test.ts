import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { firstOpen, type FormField } from "../../../shared/form/fields";
import { pack, readDraft } from "../draft";

const OLD = "file:///old/application/";
const NEW = "file:///new/application/";
const values = {
  fullName: "An",
  idFront: `${OLD}idFront-1.jpg`,
  idBack: "file:///cache/picked.jpg",
  selfie: "https://pictures.example/selfie.jpg",
};
const saved = (more: object = {}) => JSON.stringify({ userId: 7, index: 2, values: pack(values, OLD), ...more });

describe("a draft", () => {
  it("finds its photos again when the folder of the app has moved", () => {
    assert.deepEqual(readDraft(saved(), 7, NEW), {
      userId: 7,
      index: 2,
      values: { fullName: "An", idFront: `${NEW}idFront-1.jpg`, selfie: "https://pictures.example/selfie.jpg" },
    });
  });

  it("is only for the one who wrote it, and never stops the page", () => {
    assert.equal(readDraft(saved(), 8, NEW), null);
    assert.equal(readDraft(saved(), undefined, NEW), null);
    for (const broken of ["", "{", "null", JSON.stringify({ userId: 7 })])
      assert.equal(readDraft(broken, 7, NEW), null);
  });

  it("opens no step after one that is not complete", () => {
    const text = (id: string): FormField => ({ kind: "text", id, label: id });
    const steps = [{ fields: [text("a")] }, { fields: [text("b")] }, { fields: [] }];
    assert.equal(firstOpen(steps, {}), 0);
    assert.equal(firstOpen(steps, { a: "1" }), 1);
    assert.equal(firstOpen(steps, { b: "1" }), 0);
    assert.equal(firstOpen(steps, { a: "1", b: "1" }), 2);
  });
});
