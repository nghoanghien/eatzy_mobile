import React, { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { sileo } from "@repo/app-ui";
import { Avatar, Button, Sheet, TextField, ago, type SheetState } from "@repo/app-ui/kit";
import { Send } from "@repo/ui";
import type { ReviewDto } from "@/services/restaurant-api/reviews";
import { tellFailure } from "@/shared/tell";
import { Stars } from "./ReviewCard";

const LONGEST = 1000;

interface ReplySheetProps {
  sheet: SheetState & { session: number };
  review: ReviewDto;
  isSending: boolean;
  onSend: (id: number, text: string) => Promise<unknown>;
}

/** Stays built, so that it is there at the tap. Each visit starts with the answer as it is stored. */
export function ReplySheet({ sheet, review, isSending, onSend }: ReplySheetProps) {
  const [text, setText] = useState(review.reply ?? "");
  const visit = `${sheet.session}-${review.id}`;
  const [shown, setShown] = useState(visit);
  if (shown !== visit) {
    setShown(visit);
    setText(review.reply ?? "");
  }
  const wanted = text.trim();

  const send = async () => {
    try {
      await onSend(review.id, wanted);
      sheet.close();
      sileo.success({ title: "Response sent", description: `${review.customer.name} can read it now.` });
    } catch (error) {
      tellFailure("Could not send the response", error);
    }
  };

  return (
    <Sheet
      sheet={sheet}
      title={review.reply ? "Edit response" : "Reply to review"}
      height="84%"
      isForm
      footer={
        <Button
          label="Send response"
          icon={Send}
          isLoading={isSending}
          disabled={!wanted || wanted === review.reply}
          onPress={() => void send()}
        />
      }
    >
      <View className="gap-3 rounded-[32px] border border-gray-100/60 bg-white p-5" style={styles.card}>
        <View className="flex-row items-center gap-3">
          <Avatar name={review.customer.name} size={40} />
          <View className="flex-1">
            <Text numberOfLines={1} className="text-sm font-bold text-[#1A1A1A]">
              {review.customer.name}
            </Text>
            <Text className="mt-0.5 text-xs font-semibold text-gray-500">Order #{review.order.id}</Text>
          </View>
        </View>
        <View className="flex-row items-center gap-2">
          <Stars rating={review.rating} />
          <Text className="text-xs text-gray-300">·</Text>
          <Text className="text-xs font-medium text-gray-400">{ago(review.createdAt)}</Text>
        </View>
        {review.comment ? (
          <Text className="text-sm font-medium italic leading-[22px] text-[#1A1A1A]">“{review.comment}”</Text>
        ) : null}
      </View>
      <View className="px-1 pt-2">
        <TextField
          label="Your response"
          value={text}
          onChangeText={setText}
          placeholder="Type your response to this customer..."
          multiline
          maxLength={LONGEST}
          editable={!isSending}
        />
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({ card: { boxShadow: "0 4px 25px rgba(0,0,0,0.03)" } });
