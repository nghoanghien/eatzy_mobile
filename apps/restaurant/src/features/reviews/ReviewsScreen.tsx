import React from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Button, List } from "@repo/ui";
import { RestaurantBottomNav } from "../navigation";
import { Failure, panel } from "../menu/MenuParts";
import { vietnamDateTime } from "../history/history";
import { useRestaurantReviews } from "./useRestaurantReviews";
export function ReviewsScreen() {
  const reviews = useRestaurantReviews();
  const router = useRouter();
  const summary = reviews.summary.data;
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#f3f4f6" }}>
      <View style={{ padding: 16, gap: 10 }}>
        <Text style={{ fontSize: 26, fontWeight: "800" }}>
          Đánh giá & phản hồi
        </Text>
        {reviews.summary.isLoading && (
          <ActivityIndicator accessibilityLabel="Đang tải thống kê đánh giá" />
        )}
        {reviews.summary.error ? (
          <Failure
            error={reviews.summary.error}
            retry={() => void reviews.summary.refetch()}
          />
        ) : (
          summary && (
            <View style={panel}>
              <Text style={{ fontSize: 22, fontWeight: "700" }}>
                {summary.totalReviews === 0
                  ? "Chưa có đánh giá"
                  : `${summary.averageRating.toFixed(1)}/5 · ${summary.totalReviews} đánh giá`}
              </Text>
              <Text>
                {(
                  [
                    [5, summary.ratingDistribution.fiveStar],
                    [4, summary.ratingDistribution.fourStar],
                    [3, summary.ratingDistribution.threeStar],
                    [2, summary.ratingDistribution.twoStar],
                    [1, summary.ratingDistribution.oneStar],
                  ] as const
                )
                  .map(([star, count]) => `${star}★: ${count}`)
                  .join("   ")}
              </Text>
              <Text>Tỷ lệ phản hồi: {summary.responseRate.toFixed(1)}%</Text>
              <Text>
                Thời gian phản hồi:{" "}
                {`${summary.averageResponseTime.toFixed(1)} phút`}
              </Text>
            </View>
          )
        )}
        <Text>
          Đã tải {reviews.reviews.length}
          {reviews.query.data
            ? `/${reviews.query.data.pages[0]?.meta.total}`
            : ""}{" "}
          · {reviews.reviews.filter((review) => !review.reply?.trim()).length}{" "}
          chưa phản hồi trong dữ liệu đã tải
        </Text>
        {reviews.query.data &&
          reviews.reviews.length <
            (reviews.query.data.pages[0]?.meta.total ?? 0) && (
            <Text>
              Danh sách hiện chỉ hiển thị các đánh giá được trả về. Chưa hỗ trợ
              tải thêm.
            </Text>
          )}
      </View>
      {reviews.error && (
        <Failure error={reviews.error} retry={() => void reviews.refresh()} />
      )}
      {reviews.isLoading && (
        <ActivityIndicator accessibilityLabel="Đang tải đánh giá" />
      )}
      <View style={{ flex: 1 }}>
        <List
          data={reviews.reviews}
          keyExtractor={(review) => String(review.id)}
          estimatedItemSize={190}
          contentContainerStyle={{ padding: 16, paddingBottom: 120 }}
          refreshing={reviews.refreshing}
          onRefresh={() => void reviews.refresh()}
          ListEmptyComponent={
            <Text>
              {reviews.isLoading
                ? "Đang tải…"
                : reviews.error
                  ? "Chưa tải được đánh giá."
                  : "Chưa có đánh giá."}
            </Text>
          }
          ListFooterComponent={
            reviews.query.hasNextPage ? (
              <Button
                disabled={reviews.query.isFetching}
                onPress={reviews.loadMore}
              >
                {reviews.query.isFetchingNextPage
                  ? "Đang tải…"
                  : "Tải thêm đánh giá"}
              </Button>
            ) : null
          }
          renderItem={({ item: review }) => (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Đánh giá ${review.id}`}
              onPress={() =>
                router.push({
                  pathname: "/review-detail",
                  params: { id: review.id },
                })
              }
              style={{ ...panel, marginBottom: 12 }}
            >
              <Text style={{ fontSize: 18, fontWeight: "700" }}>
                {review.rating}★ · {review.customer.name}
              </Text>
              <Text>
                Đơn #{review.order.id} · {vietnamDateTime(review.createdAt)}
              </Text>
              <Text>{review.comment || "Không có nội dung nhận xét"}</Text>
              <Text
                style={{ color: review.reply?.trim() ? "#15803d" : "#9a3412" }}
              >
                {review.reply?.trim() ? "Đã phản hồi" : "Chưa phản hồi"}
              </Text>
            </Pressable>
          )}
        />
      </View>
      <RestaurantBottomNav />
    </SafeAreaView>
  );
}
