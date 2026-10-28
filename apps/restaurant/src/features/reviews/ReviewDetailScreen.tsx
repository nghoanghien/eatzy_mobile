import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Keyboard,
  ScrollView,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Button, SwipeToConfirm, toast } from "@repo/ui";
import { useRestaurantReviews } from "./useRestaurantReviews";
import { Field, Failure, panel } from "../menu/MenuParts";
import { vietnamDateTime } from "../history/history";
import { uncertainWrite } from "../menu/writeGate";
import { reviewReply } from "../../services/restaurant-api/reviews";
export function ReviewDetailScreen() {
  const params = useLocalSearchParams<{ id?: string }>();
  const router = useRouter();
  const id =
    typeof params.id === "string" &&
    /^[1-9]\d*$/.test(params.id) &&
    Number.isSafeInteger(Number(params.id))
      ? Number(params.id)
      : undefined;
  const reviews = useRestaurantReviews(id, false);
  const review = reviews.detail.data;
  const initialized = useRef<number>();
  const [draft, setDraft] = useState("");
  const [error, setError] = useState<unknown>();
  const [uncertain, setUncertain] = useState(false);
  const [confirmation, setConfirmation] = useState<{
    text: string;
    previous: string | null;
  }>();
  useEffect(() => {
    if (review && initialized.current !== review.id) {
      initialized.current = review.id;
      setDraft(review.reply ?? "");
    }
  }, [review]);
  async function submit() {
    if (!id || !confirmation || !review || reviews.pending || uncertain) return;
    if (review.reply !== confirmation.previous) {
      setConfirmation(undefined);
      setError(
        new Error(
          "Phản hồi trên server đã thay đổi. Hãy kiểm tra nội dung hiện tại trước khi xác nhận lại.",
        ),
      );
      return;
    }
    setError(undefined);
    try {
      const saved = await reviews.reply(id, confirmation.text);
      if (reviews.current()) {
        setDraft(saved.reply ?? "");
        setConfirmation(undefined);
        toast.success("Đã lưu phản hồi.");
      }
    } catch (cause) {
      if (reviews.current()) {
        setError(cause);
        setConfirmation(undefined);
        if (uncertainWrite(cause)) setUncertain(true);
      }
    }
  }
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#f3f4f6" }}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ padding: 16, paddingBottom: 80, gap: 16 }}
      >
        <Button
          variant="secondary"
          disabled={reviews.pending}
          onPress={() => router.back()}
        >
          Quay lại đánh giá
        </Button>
        <Text style={{ fontSize: 26, fontWeight: "800" }}>
          Chi tiết đánh giá
        </Text>
        {!id && <Failure error={new Error("ID đánh giá không hợp lệ.")} />}
        {(reviews.detail.isLoading || (!reviews.owner && !reviews.error)) &&
          id !== undefined && (
            <ActivityIndicator accessibilityLabel="Đang tải chi tiết đánh giá" />
          )}
        {(reviews.error || reviews.detail.error) && (
          <Failure
            error={reviews.detail.error ?? reviews.error}
            retry={() => void reviews.refresh()}
          />
        )}
        {Boolean(error) && <Failure error={error} />}
        {review && (
          <>
            <View style={panel}>
              <Text style={{ fontSize: 22, fontWeight: "700" }}>
                {review.rating}★ · {review.customer.name}
              </Text>
              <Text>Đơn #{review.order.id}</Text>
              <Text>{vietnamDateTime(review.createdAt)}</Text>
              <Text>{review.comment || "Không có nội dung nhận xét"}</Text>
            </View>
            <View style={panel}>
              <Text style={{ fontWeight: "700" }}>
                Phản hồi hiện tại trên server
              </Text>
              <Text>{review.reply?.trim() || "Chưa phản hồi"}</Text>
            </View>
            <View style={panel}>
              <Field
                label="Nội dung phản hồi"
                value={draft}
                multiline
                editable={!reviews.pending && !confirmation && !uncertain}
                onChangeText={setDraft}
              />
              <Text>
                Phản hồi sẽ hiển thị cho thực khách sau khi lưu. Bản nháp được
                giữ khi dữ liệu tự cập nhật.
              </Text>
              <Button
                disabled={
                  reviews.pending ||
                  Boolean(reviews.detail.error) ||
                  Boolean(confirmation) ||
                  uncertain ||
                  draft.trim() === (review.reply ?? "").trim()
                }
                onPress={() => {
                  try {
                    const text = reviewReply(draft);
                    Keyboard.dismiss();
                    setError(undefined);
                    setConfirmation({ text, previous: review.reply });
                  } catch (cause) {
                    setError(cause);
                  }
                }}
              >
                Kiểm tra phản hồi
              </Button>
            </View>
            {confirmation && (
              <View style={panel}>
                <Text style={{ fontWeight: "700" }}>
                  Xác nhận nội dung sẽ gửi
                </Text>
                <Text>{confirmation.text}</Text>
                <SwipeToConfirm
                  key={`${id}:${confirmation.text}`}
                  text="Vuốt để lưu phản hồi"
                  disabled={reviews.pending}
                  isLoading={reviews.pending}
                  onComplete={() => void submit()}
                />
                <Button
                  variant="secondary"
                  disabled={reviews.pending}
                  onPress={() => setConfirmation(undefined)}
                >
                  Hủy xác nhận
                </Button>
              </View>
            )}
            {uncertain && (
              <View style={panel}>
                <Text>
                  Chưa xác định kết quả gửi. Đọc lại server sẽ thay nội dung bản
                  nháp bằng phản hồi đã lưu; kiểm tra trước khi gửi tiếp.
                </Text>
                <Button
                  onPress={async () => {
                    const result = await reviews.detail.refetch();
                    if (reviews.current() && result.data && !result.error) {
                      setDraft(result.data.reply ?? "");
                      setUncertain(false);
                      setError(undefined);
                    }
                  }}
                >
                  Đọc server và thay bản nháp
                </Button>
              </View>
            )}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
