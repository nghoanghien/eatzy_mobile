import React, { useState } from "react";
import { Text, View } from "react-native";
import type { Restaurant } from "@repo/types";
import { X } from "@repo/ui";
import { Button, Card, Sheet, type SheetState, TextField } from "@repo/app-ui/kit";
import { tellIncomplete } from "@/shared/tell";

interface RejectSheetProps {
  sheet: SheetState;
  store: Restaurant;
  isSaving: boolean;
  /** Says whether it worked. */
  onReject: (reason: string) => Promise<boolean>;
}

/** Why a store cannot open yet. Its owner reads it, puts it right and applies again. */
export function RejectSheet({ sheet, store, isSaving, onReject }: RejectSheetProps) {
  const [reason, setReason] = useState("");
  const [isChecked, setIsChecked] = useState(false);
  const text = reason.trim();
  const send = async () => {
    if (!text) {
      setIsChecked(true);
      return tellIncomplete();
    }
    if (await onReject(text)) sheet.close();
  };
  return (
    <Sheet
      sheet={sheet}
      title="Reject the Store"
      isForm
      footer={<Button label="Reject" icon={X} isLoading={isSaving} onPress={() => void send()} />}
    >
      <Card>
        <View className="gap-4">
          <Text className="text-[14px] font-medium leading-[21px] text-gray-500">
            The owner of {store.name} sees this in the app and by email, and can send the store in again.
          </Text>
          <TextField
            label="What has to change?"
            isRequired
            value={reason}
            onChangeText={setReason}
            placeholder="For example: the logo is blurry, the address is not complete"
            multiline
            maxLength={500}
            error={isChecked && !text ? "Write what has to change." : undefined}
          />
        </View>
      </Card>
    </Sheet>
  );
}
