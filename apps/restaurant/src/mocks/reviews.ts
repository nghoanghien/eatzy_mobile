import type {
  HttpRequest,
  RestaurantOrderDto,
} from "../services/restaurant-api/contracts";
import type { ReviewDto } from "../services/restaurant-api/reviews";
import { reviewReply } from "../services/restaurant-api/reviews";
import {
  isRecord,
  RestaurantApiError,
} from "../services/restaurant-api/errors";
import type { ParsedQuery } from "query-string";
type StoredReview = { owner: number; dto: ReviewDto; repliedAt?: number };
const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value));
export class MockReviews {
  snapshot(owner: number): ReviewDto[] { return clone(this.rows.filter(row => row.owner === owner).map(row => row.dto)); }
  private rows: StoredReview[];
  constructor(
    private readonly now: () => number,
    orders: RestaurantOrderDto[],
  ) {
    const counts = new Map<number, number>();
    this.rows = orders
      .filter((order) => order.orderStatus === "DELIVERED")
      .map((order) => {
        const owner = order.restaurant.id;
        const index = counts.get(owner) ?? 0;
        counts.set(owner, index + 1);
        return {
          owner,
          dto: {
            id: owner * 10000 + index + 1,
            order: { id: order.id },
            customer: { ...order.customer },
            reviewTarget: "restaurant",
            targetName: "Quán cùng tên",
            rating: index >= 20 ? 5 : (index % 5) + 1,
            comment: `Đánh giá món ăn ${index + 1}`,
            reply: index % 3 === 0 ? "Cảm ơn bạn đã góp ý." : null,
            createdAt: order.createdAt,
          },
        };
      });
  }
  add(owner: number, order: RestaurantOrderDto, rating = 5) {
    if (
      order.restaurant.id !== owner ||
      order.orderStatus !== "DELIVERED" ||
      !Number.isInteger(rating) ||
      rating < 1 ||
      rating > 5
    )
      throw new RestaurantApiError(
        "Đánh giá cần đơn đã giao của đúng quán.",
        400,
      );
    if (this.rows.some((row) => row.dto.order.id === order.id))
      throw new RestaurantApiError("Đơn đã có đánh giá.", 409);
    const dto: ReviewDto = {
      id: Math.max(30000, ...this.rows.map((row) => row.dto.id)) + 1,
      order: { id: order.id },
      customer: { ...order.customer },
      reviewTarget: "restaurant",
      targetName: order.restaurant.name,
      rating,
      comment: "Đánh giá mới từ thực khách",
      reply: null,
      createdAt: new Date(this.now()).toISOString(),
    };
    this.rows.push({ owner, dto });
    return dto.id;
  }
  private owned(id: number, owner: number) {
    const row = this.rows.find((row) => row.dto.id === id);
    if (!row) throw new RestaurantApiError("Không tìm thấy đánh giá.", 404);
    if (row.owner !== owner)
      throw new RestaurantApiError("Không có quyền với đánh giá này.", 403);
    return row;
  }
  handle(
    request: HttpRequest,
    path: string,
    query: ParsedQuery,
    owner: number,
  ): { data: unknown } | undefined {
    const rows = this.rows
      .filter((row) => row.owner === owner)
      .sort(
        (a, b) =>
          Date.parse(b.dto.createdAt) - Date.parse(a.dto.createdAt) ||
          b.dto.id - a.dto.id,
      );
    if (path === "/api/v1/reviews/my-restaurant" && request.method === "GET") {
      if (Object.keys(query).length)
        throw new RestaurantApiError(
          "Owner wrapper không có query params.",
          400,
        );
      return {
        data: {
          result: clone(rows.slice(0, 20).map((row) => row.dto)),
          meta: {
            page: 1,
            pages: Math.ceil(rows.length / 20),
            total: rows.length,
          },
        },
      };
    }
    if (path === "/api/v1/reviews/target-id" && request.method === "GET") {
      if (
        Object.keys(query).some(
          (key) => !["page", "size", "targetId", "reviewTarget"].includes(key),
        ) ||
        query.reviewTarget !== "restaurant" ||
        typeof query.targetId !== "string" ||
        !/^[1-9]\d*$/.test(query.targetId)
      )
        throw new RestaurantApiError("Target query không hợp lệ.", 400);
      if (Number(query.targetId) !== owner)
        throw new RestaurantApiError("Chỉ xem dữ liệu quán đang quản lý.", 403);
      const integer = (name: string, fallback: number, max: number) => {
        const raw = query[name];
        if (
          raw !== undefined &&
          (typeof raw !== "string" || !/^[1-9]\d*$/.test(raw))
        )
          throw new RestaurantApiError("Phân trang không hợp lệ.", 400);
        const value = raw === undefined ? fallback : Number(raw);
        if (!Number.isSafeInteger(value) || value > max)
          throw new RestaurantApiError("Phân trang vượt giới hạn.", 400);
        return value;
      };
      const page = integer("page", 1, Number.MAX_SAFE_INTEGER),
        size = integer("size", 20, 100);
      return {
        data: {
          result: clone(
            rows.slice((page - 1) * size, page * size).map((row) => row.dto),
          ),
          meta: {
            page,
            pageSize: size,
            total: rows.length,
            pages: Math.ceil(rows.length / size),
          },
        },
      };
    }
    if (
      path === "/api/v1/restaurants/reports/reviews" &&
      request.method === "GET"
    ) {
      if (Object.keys(query).length)
        throw new RestaurantApiError("Summary không nhận khoảng ngày.", 400);
      const buckets = [1, 2, 3, 4, 5].map(
        (rating) => rows.filter((row) => row.dto.rating === rating).length,
      );
      const replied = rows.filter(
        (row) => row.dto.reply !== null && row.dto.reply.trim() !== "",
      );
      const timed = replied.filter((row) => row.repliedAt !== undefined);
      return {
        data: {
          averageRating: rows.length
            ? rows.reduce((sum, row) => sum + row.dto.rating, 0) / rows.length
            : 0,
          totalReviews: rows.length,
          ratingDistribution: {
            oneStar: buckets[0],
            twoStar: buckets[1],
            threeStar: buckets[2],
            fourStar: buckets[3],
            fiveStar: buckets[4],
          },
          responseRate: rows.length ? (replied.length / rows.length) * 100 : 0,
          averageResponseTime: timed.length
            ? timed.reduce(
                (sum, row) =>
                  sum +
                  Math.max(0, row.repliedAt! - Date.parse(row.dto.createdAt)) /
                    60000,
                0,
              ) / timed.length
            : null,
          recentReviews: rows.slice(0, 5).map(({ dto }) => ({
            id: String(dto.id),
            orderId: String(dto.order.id),
            orderCode: String(dto.order.id),
            customerName: dto.customer.name,
            rating: dto.rating,
            comment: dto.comment,
            reply: dto.reply,
            dishNames: [],
            createdAt: dto.createdAt,
          })),
        },
      };
    }
    const detail = /^\/api\/v1\/reviews\/([1-9]\d*)$/.exec(path);
    if (detail && request.method === "GET")
      return { data: clone(this.owned(Number(detail[1]), owner).dto) };
    if (path === "/api/v1/reviews" && request.method === "PUT") {
      const body = request.body;
      if (
        !isRecord(body) ||
        Object.keys(body).some((key) => !["id", "reply"].includes(key)) ||
        typeof body.id !== "number" ||
        !Number.isSafeInteger(body.id) ||
        body.id <= 0 ||
        typeof body.reply !== "string"
      )
        throw new RestaurantApiError("Body phản hồi không hợp lệ.", 400);
      const row = this.owned(body.id, owner);
      const reply = reviewReply(body.reply);
      row.dto.reply = reply;
      row.repliedAt = this.now();
      return { data: clone(row.dto) };
    }
    return undefined;
  }
}
