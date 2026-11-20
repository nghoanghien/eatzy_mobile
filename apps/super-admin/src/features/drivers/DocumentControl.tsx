import React from "react";
import { Text, View } from "react-native";
import type { DriverProfile, VerificationStatus } from "@repo/types";
import { Check, ImageWithFallback, Maximize2, Pressable, X, type LucideIcon } from "@repo/ui";
import { TextField } from "@/components/Fields";
import { Pill } from "@/components/Pill";
import { documentStatus } from "@/shared/labels";
import { statusOf, type DriverDocument } from "./driver";

interface DocumentControlProps {
  document: DriverDocument;
  values: Partial<DriverProfile>;
  onChange: (change: Partial<DriverProfile>) => void;
  onView: (uri: string, label: string) => void;
}

/** One document of a driver: its picture, and the decision about it. */
export function DocumentControl({ document, values, onChange, onView }: DocumentControlProps) {
  const { label, image, reason } = document;
  const uri = values[image] as string | undefined;
  const status = statusOf(values, document);

  const decide = (next: VerificationStatus) =>
    onChange({
      [document.status]: next,
      // A reason only goes with a refusal
      ...(next === "APPROVED" && reason ? { [reason]: "" } : {}),
    });
  const button = (Icon: LucideIcon, next: VerificationStatus, name: string, on: string, ink: string) => {
    const isOn = status === next;
    return (
      <Pressable
        onPress={() => decide(next)}
        accessibilityRole="button"
        accessibilityLabel={`${name} ${label}`}
        accessibilityState={{ selected: isOn }}
        className={`h-12 flex-1 flex-row items-center justify-center gap-2 rounded-2xl active:scale-95 ${
          isOn ? on : "bg-gray-100"
        }`}
      >
        <Icon size={16} color={isOn ? "#FFFFFF" : ink} strokeWidth={3} />
        <Text className={`text-[13px] font-bold ${isOn ? "text-white" : "text-gray-700"}`}>{name}</Text>
      </Pressable>
    );
  };

  return (
    <View className="gap-3 rounded-[24px] border border-gray-100 p-3">
      <View className="flex-row items-center justify-between gap-3 px-1">
        <Text className="flex-1 text-sm font-bold text-gray-900">{label}</Text>
        <Pill {...documentStatus(status)} />
      </View>
      {uri ? (
        <Pressable
          onPress={() => onView(uri, label)}
          accessibilityRole="imagebutton"
          accessibilityLabel={`View photo of ${label}`}
          className="h-44 overflow-hidden rounded-[18px] bg-gray-100 active:scale-[0.98]"
        >
          <ImageWithFallback source={uri} placeholderMode="horizontal" containerClassName="w-full h-full" />
          <View className="absolute bottom-2 right-2 h-9 w-9 items-center justify-center rounded-xl bg-black/60">
            <Maximize2 size={15} color="#FFFFFF" />
          </View>
        </Pressable>
      ) : (
        <View className="h-16 items-center justify-center rounded-[18px] bg-gray-50">
          <Text className="text-xs font-semibold text-gray-400">No photo yet</Text>
        </View>
      )}
      <View className="flex-row gap-2">
        {button(X, "REJECTED", "Reject", "bg-red-600", "#DC2626")}
        {button(Check, "APPROVED", "Approve", "bg-lime-500", "#65A30D")}
      </View>
      {status === "REJECTED" && reason ? (
        <TextField
          label="Reason for rejection"
          value={(values[reason] as string | undefined) ?? ""}
          onChangeText={(text) => onChange({ [reason]: text })}
          placeholder="For example: blurry photo, expired papers, name does not match"
          multiline
        />
      ) : null}
    </View>
  );
}
