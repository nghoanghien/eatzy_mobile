import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { atLeast, issuesOf, type FormField } from "../../../shared/form/fields";

const FIELDS: FormField[] = [
  { kind: "text", id: "name", label: "Name", check: atLeast(2, "Too short") },
  { kind: "date", id: "born", label: "Born" },
  { kind: "photo", id: "photo", label: "Photo", ratio: 1 },
  { kind: "photo", id: "card", label: "Card", ratio: 1, isOptional: true },
];

describe("a form described by its fields", () => {
  it("asks for everything that is not optional", () => {
    assert.deepEqual(issuesOf(FIELDS, {}), {
      name: "Fill in this field",
      born: "Choose one",
      photo: "Choose a photo",
    });
  });

  it("checks what was filled in, and is content in the end", () => {
    const values = { name: " a ", born: "1998-02-03", photo: "file:///a.jpg" };
    assert.deepEqual(issuesOf(FIELDS, values), { name: "Too short" });
    assert.deepEqual(issuesOf(FIELDS, { ...values, name: "An" }), {});
  });
});
