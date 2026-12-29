import React from "react";
import { Text, View } from "react-native";
import { Columns, FadeUp } from "@repo/app-ui";
import { Pill } from "@repo/app-ui/kit";
import { ChevronRight, Pressable, Smile } from "@repo/ui";
import type { Briefing, ReplyDraft, ReviewAlert } from "@/services/restaurant-api/advisor";
import { Row, Tile } from "@/features/reports/ReportKit";
import { Stars } from "@/features/reviews/ReviewCard";
import { Heading, Meter, Points, Surface } from "./AdvisorParts";

const percent = (rate: number) => `${Math.round(rate * 100)}%`;

interface ReviewsViewProps {
  data: Briefing;
  /** Reviews that were answered from here. */
  sentIds: ReadonlySet<number>;
  onDraft: (draft: ReplyDraft) => void;
}

export function ReviewsView({ data, sentIds, onDraft }: ReviewsViewProps) {
  const { count, rating, replyRate, alerts } = data.reviews;
  const drafts = data.reviews.drafts.filter(({ reviewId }) => !sentIds.has(reviewId));
  return (
    <View className="gap-3">
      <Row>
        <Tile
          look="black"
          label="Rating"
          value={rating === null ? "--" : rating.toFixed(1)}
          note={`${count} reviews`}
        />
        <Tile
          label="Answered"
          value={replyRate === null ? "--" : percent(replyRate)}
          note={
            drafts.length > 0
              ? drafts.length === 1
                ? "1 draft is ready"
                : `${drafts.length} drafts are ready`
              : "Nothing is waiting"
          }
        />
      </Row>
      <Columns>
        {alerts.map((alert, i) => (
          <FadeUp key={alert.code} delay={i * 60}>
            <AlertCard alert={alert} />
          </FadeUp>
        ))}
        {drafts.length > 0 ? (
          <FadeUp delay={100}>
            <View className="gap-3">
              <Heading title="Answers to send" note="Read them first" />
              <Surface className="py-2">
                {drafts.map((draft, i) => (
                  <Pressable
                    key={draft.reviewId}
                    onPress={() => onDraft(draft)}
                    accessibilityRole="button"
                    accessibilityLabel="Read the answer and send it"
                    className={`flex-row items-center gap-3 py-3.5 active:opacity-60 ${i > 0 ? "border-t border-gray-100" : ""}`}
                  >
                    <View className="flex-1 gap-1.5">
                      <Stars rating={draft.rating} />
                      <Text numberOfLines={2} className="text-sm font-semibold leading-5 text-[#1A1A1A]">
                        {draft.comment || "No comment"}
                      </Text>
                      <Text numberOfLines={1} className="text-[13px] font-medium text-gray-500">
                        {draft.draft}
                      </Text>
                    </View>
                    <ChevronRight size={18} color="#9CA3AF" />
                  </Pressable>
                ))}
              </Surface>
            </View>
          </FadeUp>
        ) : null}
      </Columns>
      {alerts.length === 0 && drafts.length === 0 ? (
        <Surface className="items-center gap-2 py-8">
          <View className="h-12 w-12 items-center justify-center rounded-full bg-lime-100">
            <Smile size={22} color="#4D7C0F" />
          </View>
          <Text className="text-base font-bold text-[#1A1A1A]">No new complaints</Text>
          <Text className="text-center text-[13px] font-medium text-gray-500">
            You will see it here when customers mention the same problem more often.
          </Text>
        </Surface>
      ) : null}
    </View>
  );
}

function AlertCard({ alert }: { alert: ReviewAlert }) {
  const most = Math.max(alert.recentRate, alert.usualRate, 0.01);
  const isSerious = alert.severity === "high";
  return (
    <Surface className="gap-4">
      <View className="flex-row items-start gap-3">
        <Text className="flex-1 text-base font-bold leading-[22px] tracking-tight text-[#1A1A1A]">{alert.label}</Text>
        <Pill label={isSerious ? "Serious" : "Keep an eye on it"} tone={isSerious ? "red" : "amber"} />
      </View>
      <View className="gap-3">
        <Rate
          name={`Lately, in ${alert.mentions} of ${alert.recentReviews} reviews`}
          rate={alert.recentRate}
          most={most}
          color={isSerious ? "#EF4444" : "#F59E0B"}
        />
        <Rate name="Usually" rate={alert.usualRate} most={most} color="#D1D5DB" />
      </View>
      {alert.actions.length + alert.checks.length > 0 ? (
        <View className="gap-4 rounded-[24px] bg-gray-50 p-4">
          <Points title="What to do" points={alert.actions} />
          <Points title="Check first" points={alert.checks} />
        </View>
      ) : null}
    </Surface>
  );
}

const Rate = ({ name, rate, most, color }: { name: string; rate: number; most: number; color: string }) => (
  <View className="gap-1.5">
    <View className="flex-row justify-between">
      <Text className="text-[13px] font-medium text-gray-600">{name}</Text>
      <Text className="text-[13px] font-bold text-[#1A1A1A]">{percent(rate)}</Text>
    </View>
    <Meter value={rate / most} color={color} />
  </View>
);
