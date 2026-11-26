import assert from "node:assert/strict";
import test from "node:test";
import {
  decodeOwnerReviews,
  decodeReview,
  decodeReviewSummary,
  reviewPaging,
  reviewReply,
} from "../reviews";
test("review decoders preserve null replies, owner metadata without fabricated page size and nullable summary", () => {
  const review = {
    id: 1,
    order: { id: 2 },
    customer: { id: 3, name: "A" },
    reviewTarget: "restaurant",
    targetName: "Cùng tên",
    rating: 1,
    comment: "",
    reply: null,
    createdAt: "2026-12-25T00:00:00Z",
  };
  assert.equal(decodeReview(review).reply, null);
  assert.deepEqual(
    decodeOwnerReviews({
      result: [review],
      meta: { page: 1, pages: 2, total: 21 },
    }).meta,
    { page: 1, pages: 2, total: 21 },
  );
  assert.throws(() => decodeReview({ ...review, rating: 0 }));
  assert.throws(() => decodeReview({ ...review, reply: undefined }));
  const summary = {
    averageRating: 0,
    totalReviews: 0,
    ratingDistribution: {
      oneStar: 0,
      twoStar: 0,
      threeStar: 0,
      fourStar: 0,
      fiveStar: 0,
    },
    responseRate: 0,
    averageResponseTime: 0,
    recentReviews: [],
  };
  assert.equal(decodeReviewSummary(summary).averageResponseTime, 0);
  assert.equal(
    decodeReviewSummary({ ...summary, averageResponseTime: null })
      .averageResponseTime,
    null,
  );
  assert.throws(() => decodeReviewSummary({ ...summary, totalReviews: 1 }));
  assert.throws(() =>
    decodeReviewSummary({ ...summary, averageResponseTime: undefined }),
  );
});
test("review inputs require exact IDs/page bounds and nonempty replies", () => {
  assert.deepEqual(reviewPaging(2, 999), { page: 2, size: 100 });
  assert.throws(() => reviewPaging(0));
  assert.throws(() => reviewPaging(1, NaN));
  assert.equal(reviewReply("  Cảm ơn!  "), "Cảm ơn!");
  assert.throws(() => reviewReply("  "));
});
