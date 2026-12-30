import React from "react";
import { View } from "react-native";
import { Chip } from "./Chip";
import { datesOf } from "./spans";
import type { Period } from "./usePeriod";
import { useTapped } from "./useTapped";

interface PeriodChipsProps {
  period: Period;
  onChooseDates: () => void;
}

/** Week, month or days of one's own. The tapped one is on before the report has followed. */
export function PeriodChips({ period: { mode, range, show }, onChooseDates }: PeriodChipsProps) {
  const [shown, tap] = useTapped(mode);
  const open = (next: "week" | "month") => () => {
    tap(next);
    show(next);
  };
  return (
    <View className="flex-row gap-2">
      <Chip label="Week" isOn={shown === "week"} onPress={open("week")} />
      <Chip label="Month" isOn={shown === "month"} onPress={open("month")} />
      <Chip
        label={shown === "custom" ? datesOf(range) : "Custom"}
        isOn={shown === "custom"}
        hasMore
        onPress={onChooseDates}
      />
    </View>
  );
}
