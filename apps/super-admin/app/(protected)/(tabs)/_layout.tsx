import React from "react";
import { useReadyTabs, TabPages } from "@repo/app-ui";
import { PAGES } from "@/features/navigation/pages";
import { usePages } from "@/features/navigation/usePages";

/** The pages stay mounted, and those not opened yet wait with a loader only, see `builtWhenOpened`. */
export default function TabsLayout() {
  const { pages, first } = usePages();
  const readyCount = useReadyTabs(pages.length);
  // Back leads to the first one, so the pages this admin does not have come last
  const all = [...pages, ...PAGES.map(({ id }) => id).filter((id) => !pages.includes(id))];

  return (
    <TabPages hasRail initialRouteName={first} readyPages={pages.slice(0, readyCount)}>
      {all.map((id) => (
        <TabPages.Screen key={id} name={id} />
      ))}
    </TabPages>
  );
}
