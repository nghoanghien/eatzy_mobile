import React, { useState, useTransition } from "react";
import { ListFilter, useOverlayState } from "@repo/ui";
import { count, vnd } from "../kit/format";
import { RoundButton } from "../kit/Sheet";
import { ProfileSubPage, type SubPageShell } from "../profile/ProfileSubPage";
import { PullToRefresh } from "../ui/PullToRefresh";
import { MoneyReport, type MoneyReportProps } from "./MoneyReport";
import { OptionsSheet } from "./OptionsSheet";
import { sumOf, type Measure } from "./spans";

interface MoneyPageProps extends Omit<MoneyReportProps, "measure"> {
  shell: SubPageShell;
  /** What can be looked at, the first one before the others. A button in the title chooses between them. */
  measures: [Measure, ...Measure[]];
}

/** The page of a report about money. */
export function MoneyPage({ shell, measures, ...report }: MoneyPageProps) {
  const { period, data, noun } = report;
  const [measure, setMeasure] = useState(measures[0]);
  const [, startTransition] = useTransition();
  const sheet = useOverlayState();
  const { days } = data;
  const options = measures.map(({ id, label, isCount }) => {
    const amount = days && sumOf(days, period.shown, id).amount;
    return { id, label, detail: amount === undefined ? undefined : isCount ? count(amount, noun) : vnd(amount) };
  });
  return (
    <>
      <ProfileSubPage
        {...shell}
        refreshControl={<PullToRefresh onRefresh={data.refresh} />}
        actions={
          measures.length > 1 ? (
            <RoundButton icon={ListFilter} label="Choose what to show" onPress={() => sheet.setIsOpen(true)} />
          ) : undefined
        }
      >
        <MoneyReport {...report} measure={measure} />
      </ProfileSubPage>
      {measures.length > 1 ? (
        <OptionsSheet
          state={sheet}
          title="What to show"
          icon={ListFilter}
          options={options}
          value={measure.id}
          onPick={(id) => startTransition(() => setMeasure(measures.find((one) => one.id === id) ?? measures[0]))}
        />
      ) : null}
    </>
  );
}
