import type { ReviewDTO } from "../index";
import type { Decoder, Page } from "./contracts";
import { decodePage, positiveId } from "./decoders";
import { invalidResponse, isRecord, RestaurantApiError } from "./errors";
export type ReviewDto = ReviewDTO;
export type OwnerReviewPage = {
  result: ReviewDto[];
  meta: { page: number; pages: number; total: number; pageSize?: number };
};
export type ReviewSummary = import("../report").ReviewSummaryDTO;
const finite = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value);
const count = (value: unknown): value is number =>
  finite(value) && Number.isSafeInteger(value) && value >= 0;
export const decodeReview: Decoder<ReviewDto> = (value) => {
  if (
    !isRecord(value) ||
    !positiveId(value.id) ||
    !isRecord(value.order) ||
    !positiveId(value.order.id) ||
    !isRecord(value.customer) ||
    !positiveId(value.customer.id) ||
    typeof value.customer.name !== "string" ||
    !["restaurant", "driver"].includes(String(value.reviewTarget)) ||
    typeof value.targetName !== "string" ||
    !finite(value.rating) ||
    !Number.isInteger(value.rating) ||
    value.rating < 1 ||
    value.rating > 5 ||
    typeof value.comment !== "string" ||
    !(value.reply === null || typeof value.reply === "string") ||
    typeof value.createdAt !== "string" ||
    !/(?:Z|[+-]\d{2}:\d{2})$/.test(value.createdAt) ||
    !Number.isFinite(Date.parse(value.createdAt))
  )
    invalidResponse();
  return {
    id: value.id,
    order: { id: value.order.id },
    customer: { id: value.customer.id, name: value.customer.name },
    reviewTarget: value.reviewTarget === "restaurant" ? "restaurant" : "driver",
    targetName: value.targetName,
    rating: value.rating,
    comment: value.comment,
    reply: value.reply,
    createdAt: value.createdAt,
  };
};
export const decodeOwnerReviews: Decoder<OwnerReviewPage> = (value) => {
  if (!isRecord(value) || !isRecord(value.meta) || !Array.isArray(value.result))
    invalidResponse();
  const { page, pages, total, pageSize } = value.meta;
  if (
    !positiveId(page) ||
    !count(pages) ||
    !count(total) ||
    (pageSize !== undefined && !positiveId(pageSize))
  )
    invalidResponse();
  return {
    result: value.result.map(decodeReview),
    meta: {
      page,
      pages,
      total,
      ...(pageSize === undefined ? {} : { pageSize: pageSize as number }),
    },
  };
};
export const decodeReviewPage: Decoder<Page<ReviewDto>> =
  decodePage(decodeReview);
export const decodeReviewSummary: Decoder<ReviewSummary> = (value) => {
  if (
    !isRecord(value) ||
    !finite(value.averageRating) ||
    value.averageRating < 0 ||
    value.averageRating > 5 ||
    !count(value.totalReviews) ||
    !isRecord(value.ratingDistribution) ||
    !finite(value.responseRate) ||
    value.responseRate < 0 ||
    value.responseRate > 100 ||
    !(
      value.averageResponseTime === null ||
      (finite(value.averageResponseTime) && value.averageResponseTime >= 0)
    ) ||
    !Array.isArray(value.recentReviews)
  )
    invalidResponse();
  const keys = [
    "oneStar",
    "twoStar",
    "threeStar",
    "fourStar",
    "fiveStar",
  ] as const;
  const distribution = value.ratingDistribution;
  for (const row of value.recentReviews) {
    if (
      !isRecord(row) ||
      ![
        "id",
        "orderId",
        "orderCode",
        "customerName",
        "comment",
        "createdAt",
      ].every((key) => typeof row[key] === "string") ||
      !finite(row.rating) ||
      !(row.reply === null || typeof row.reply === "string") ||
      !Array.isArray(row.dishNames) ||
      !row.dishNames.every((name) => typeof name === "string")
    )
      invalidResponse();
  }
  if (
    !keys.every((key) => count(distribution[key])) ||
    keys.reduce((sum, key) => sum + (distribution[key] as number), 0) !==
      value.totalReviews
  )
    invalidResponse();
  return {
    averageRating: value.averageRating,
    totalReviews: value.totalReviews,
    ratingDistribution: distribution as ReviewSummary["ratingDistribution"],
    responseRate: value.responseRate,
    averageResponseTime: value.averageResponseTime,
    recentReviews: value.recentReviews as ReviewSummary["recentReviews"],
  };
};
export function reviewPaging(page = 1, size = 20) {
  if (!positiveId(page) || !positiveId(size))
    throw new RestaurantApiError("This page of reviews is not valid.", 400);
  return { page, size: Math.min(size, 100) };
}
export function reviewReply(value: string): string {
  if (!value.trim())
    throw new RestaurantApiError("Enter a response.", 400);
  return value.trim();
}
