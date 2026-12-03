import React, { useState } from "react";
import { Text, View } from "react-native";
import { sileo } from "@repo/app-ui";
import { Button, Sheet, TextField, type SheetState } from "@repo/app-ui/kit";
import { DottedText, Pressable, Send } from "@repo/ui";
import type { ReplyDraft } from "@/services/restaurant-api/advisor";
import { Stars } from "@/features/reviews/ReviewCard";
import { tellFailure } from "@/shared/tell";
import { Surface } from "./AdvisorParts";

interface DraftSheetProps {
  sheet: SheetState;
  draft: ReplyDraft;
  onSend: (reviewId: number, text: string) => Promise<unknown>;
}

/** The advisor only proposes: the owner reads the answer, changes it and sends it. */
export function DraftSheet({ sheet, draft, onSend }: DraftSheetProps) {
  const [text, setText] = useState(draft.draft);
  const [isSending, setIsSending] = useState(false);

  const send = async () => {
    setIsSending(true);
    try {
      await onSend(draft.reviewId, text.trim());
      sheet.close();
      sileo.success({ title: "Response sent", description: "The customer can read it now." });
    } catch (error) {
      tellFailure("Could not send the response", error);
    } finally {
      setIsSending(false);
    }
  };

  return (
    <Sheet
      sheet={sheet}
      title="Reply to review"
      height="84%"
      isForm
      footer={
        <Button
          label="Send response"
          icon={Send}
          isLoading={isSending}
          disabled={!text.trim()}
          onPress={() => void send()}
        />
      }
    >
      <Surface className="gap-3">
        <Stars rating={draft.rating} size={14} />
        <Text className="text-[15px] font-medium leading-6 text-[#1A1A1A]">{draft.comment || "No comment"}</Text>
      </Surface>
      <View className="gap-3 px-1 pt-2">
        <TextField
          label="Your response"
          value={text}
          onChangeText={setText}
          multiline
          maxLength={1000}
          editable={!isSending}
          hint="Written by the advisor. Change what does not sound like you."
        />
        {text !== draft.draft ? (
          <Pressable
            onPress={() => setText(draft.draft)}
            hitSlop={8}
            accessibilityRole="button"
            className="self-start active:opacity-60"
          >
            <DottedText className="text-[13px] font-bold text-gray-500">Back to the first draft</DottedText>
          </Pressable>
        ) : null}
      </View>
    </Sheet>
  );
}
