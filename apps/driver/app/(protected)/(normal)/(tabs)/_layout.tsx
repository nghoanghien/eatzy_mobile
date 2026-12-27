import React from "react";
import { useReadyTabs, TabPages } from "@repo/app-ui";
import { FIRST_TAB, TABS } from "@/features/navigation/tabs";

/** The map goes on behind the menu of a tablet. */
const UNDER_RAIL = [FIRST_TAB];
const OTHERS = TABS.map(({ id }) => id).filter((id) => id !== FIRST_TAB);

/** The pages stay mounted, and those not opened yet are built one by one while the driver looks at the first. */
export default function TabsLayout() {
  const readyCount = useReadyTabs(TABS.length);

  return (
    <TabPages
      hasRail
      underRail={UNDER_RAIL}
      initialRouteName={FIRST_TAB}
      readyPages={[FIRST_TAB, ...OTHERS.slice(0, readyCount - 1)]}
    >
      {TABS.map(({ id }) => (
        <TabPages.Screen key={id} name={id} />
      ))}
    </TabPages>
  );
}
