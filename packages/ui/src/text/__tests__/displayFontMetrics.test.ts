import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { getDisplayTextFix } from "../displayFontMetrics";

describe("getDisplayTextFix", () => {
  it("keeps the layout height unchanged", () => {
    for (const [size, lh] of [[30, 36], [48, 48], [24, 32], [14, 20], [36, undefined]] as const) {
      const fix = getDisplayTextFix(size, lh);
      if (!fix) continue;
      assert.equal(fix.paddingTop + fix.marginTop + fix.marginBottom, 0);
    }
  });

  it("leaves room for stacked Vietnamese accents when the line is tight", () => {
    const fix = getDisplayTextFix(48, 48);
    assert.ok(fix && fix.paddingTop >= Math.floor(48 * (2420 - 1763) / 2048));
  });

  it("does nothing when the line is already tall enough", () => {
    assert.equal(getDisplayTextFix(16, 28), null);
  });
});
