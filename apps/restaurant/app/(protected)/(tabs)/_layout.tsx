import React from "react";
import { useReadyTabs, TabPages } from "@repo/app-ui";
import { FIRST_TAB, TABS } from "@/features/navigation/tabs";
import { useStoreTabs } from "@/features/navigation/useStoreTabs";

/** The pages stay mounted, and those not opened yet wait with a loader only, see `builtWhenOpened`. */
export default function TabsLayout() {
  const tabs = useStoreTabs();
  const readyCount = useReadyTabs(tabs.length);

  return (
    <TabPages hasRail initialRouteName={FIRST_TAB} readyPages={tabs.slice(0, readyCount).map(({ id }) => id)}>
      {TABS.map(({ id }) => (
        <TabPages.Screen key={id} name={id} />
      ))}
    </TabPages>
  );
}
