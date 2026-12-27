import React from "react";
import { useReadyTabs, TabPages } from "@repo/app-ui";
import { FIRST_TAB, TABS } from "@/features/navigation/tabs";

/** The pages stay mounted, and those not opened yet are built one by one while the user looks at the first. */
export default function TabsLayout() {
  const readyCount = useReadyTabs(TABS.length);

  return (
    <TabPages hasRail initialRouteName={FIRST_TAB} readyPages={TABS.slice(0, readyCount).map(({ id }) => id)}>
      {TABS.map(({ id }) => (
        <TabPages.Screen key={id} name={id} />
      ))}
    </TabPages>
  );
}
