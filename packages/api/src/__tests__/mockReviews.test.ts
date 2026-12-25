import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { handleMockRequest } from "../mockAdapter";

describe("mock reviews", () => {
  it("returns the reviews of one order as a plain list", async () => {
    const res = await handleMockRequest("/api/v1/reviews/order/1004");
    assert.ok(Array.isArray(res.data));
    assert.ok(res.data.length > 0);
    assert.ok(res.data.every((r: { order: { id: number } }) => r.order.id === 1004));
  });

  it("keeps a new review so that its order shows it", async () => {
    await handleMockRequest("/api/v1/reviews", "POST", {
      order: { id: 1001 },
      reviewTarget: "driver",
      rating: 4,
      comment: "ok",
    });
    const res = await handleMockRequest("/api/v1/reviews/order/1001");
    assert.deepStrictEqual(
      res.data.map((r: { reviewTarget: string; rating: number }) => [r.reviewTarget, r.rating]),
      [["driver", 4]]
    );
  });
});
