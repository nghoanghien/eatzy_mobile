import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { ago, shortVnd, signedVnd, thousands, vehicleName } from "@repo/app-ui/format";
import { all, contains, oneOf } from "../query";

describe("filters for the backend", () => {
  it("joins what is there and leaves out the rest", () => {
    assert.equal(all(["", ""]), undefined);
    assert.equal(
      all([contains(["name"], " bún "), oneOf("status", ["OPEN", "LOCKED"])]),
      "name ~~ 'bún' and status in ['OPEN','LOCKED']",
    );
    assert.equal(contains(["a", "b"], "x"), "(a ~~ 'x' or b ~~ 'x')");
  });

  it("does not let a quote end the text", () => {
    assert.equal(contains(["name"], "x' or id > 0"), "name ~~ 'x\\' or id > 0'");
  });
});

describe("money and time", () => {
  it("writes money as it is written in Vietnam", () => {
    assert.equal(thousands(1234567), "1.234.567");
    assert.equal(signedVnd(-5000), "-5.000đ");
    assert.equal(signedVnd(5000), "+5.000đ");
    assert.deepEqual([950, 45_000, 1_200_000, 2_500_000_000].map(shortVnd), ["950", "45k", "1.2M", "2.5B"]);
  });

  it("tells how long ago something was", () => {
    const now = Date.parse("2026-12-26T12:00:00Z");
    assert.equal(ago("2026-12-26T11:59:50Z", now), "just now");
    assert.equal(ago("2026-12-26T09:00:00Z", now), "3 hours ago");
    assert.equal(ago("2026-12-24T09:00:00Z", now), "2 days ago");
  });
});

it("the brand of a vehicle is said once", () => {
  assert.equal(vehicleName("Honda", "Honda Vision"), "Honda Vision");
  assert.equal(vehicleName("Honda", "Vision"), "Honda Vision");
  assert.equal(vehicleName("Honda", null), "Honda");
  assert.equal(vehicleName(null, "Vision"), "Vision");
  assert.equal(vehicleName(), "");
});
