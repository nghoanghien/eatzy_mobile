import React, { useState } from "react";
import { View } from "react-native";
import { sileo } from "@repo/app-ui";
import { Button, ImageField, Sheet, TextField, type SheetState } from "@repo/app-ui/kit";
import { useSwipeConfirmation } from "@repo/ui";
import type { RestaurantDto } from "@/services/restaurant-api/contracts";
import type { StorePatch } from "@/services/restaurant-api/store";
import { tellFailure, tellIncomplete } from "@/shared/tell";
import { uploadPicture } from "@/shared/upload";
import { draftFromStore, storeDraftDirty, storeDraftPatch } from "./draft";

const PHONE = /^\+?[\d\s.-]{8,15}$/;

interface InfoSheetProps {
  sheet: SheetState;
  store: RestaurantDto;
  isSaving: boolean;
  onSave: (patch: StorePatch) => Promise<unknown>;
}

export function InfoSheet({ sheet, store, isSaving, onSave }: InfoSheetProps) {
  const { confirm } = useSwipeConfirmation();
  const [draft, setDraft] = useState(() => draftFromStore(store));
  const [isChecked, setIsChecked] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const set = (patch: Partial<typeof draft>) => setDraft((now) => ({ ...now, ...patch }));

  const wrongName = draft.name.trim().length < 2 ? "At least 2 letters." : undefined;
  const wrongPhone = PHONE.test(draft.contactPhone.trim()) ? undefined : "Enter a valid phone number.";

  const save = async () => {
    setIsSending(true);
    try {
      const avatarUrl = await uploadPicture(draft.avatarUrl, "restaurants");
      await onSave(storeDraftPatch(store, { ...draft, avatarUrl }));
      sheet.close();
      sileo.success({ title: "Store updated", description: "Customers can see the changes now." });
    } catch (error) {
      tellFailure("Could not save the store", error);
    } finally {
      setIsSending(false);
    }
  };

  return (
    <Sheet
      sheet={sheet}
      title="Edit general info"
      isForm
      footer={
        <Button
          label="Save changes"
          disabled={!storeDraftDirty(store, draft)}
          isLoading={isSaving || isSending}
          onPress={() => {
            if (wrongName || wrongPhone) {
              setIsChecked(true);
              tellIncomplete("Look for the fields in red.");
              return;
            }
            confirm({
              title: "Save changes?",
              description: "Customers will see the new information.",
              confirmText: "Slide to save",
              type: "success",
              onConfirm: save,
            });
          }}
        />
      }
    >
      <View className="gap-3.5 px-1 pt-1">
        <View className="w-32 self-center">
          <ImageField label="Logo" uri={draft.avatarUrl || undefined} onChange={(avatarUrl) => set({ avatarUrl })} />
        </View>
        <TextField
          isDashed
          label="Store name"
          isRequired
          value={draft.name}
          onChangeText={(name) => set({ name })}
          maxLength={120}
          error={isChecked ? wrongName : undefined}
        />
        <TextField
          isDashed
          label="About"
          value={draft.description}
          onChangeText={(description) => set({ description })}
          placeholder="What your store is known for"
          multiline
          maxLength={500}
        />
        <TextField
          isDashed
          label="Phone support"
          isRequired
          value={draft.contactPhone}
          onChangeText={(contactPhone) => set({ contactPhone })}
          keyboardType="phone-pad"
          error={isChecked ? wrongPhone : undefined}
        />
      </View>
    </Sheet>
  );
}
