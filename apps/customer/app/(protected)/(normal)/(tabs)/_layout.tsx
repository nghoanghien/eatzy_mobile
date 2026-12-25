import React from "react";
import { useReadyTabs, TabPages, useIsTablet } from "@repo/app-ui";
import { TabsHeader } from "@/features/navigation/components/TabletHeader";

const TABS = ["home", "current-orders", "favorites", "order-history", "profile"] as const;

/**
 * The pages of the bottom bar. They stay mounted, and the ones not opened yet are built while the user looks at
 * Home: building a page on the tap itself took over a second, with nothing on screen to answer the tap.
 */
export default function TabsLayout() {
  const readyCount = useReadyTabs(TABS.length);
  const isTablet = useIsTablet();

  return (
    <>
      <TabPages initialRouteName="home" readyPages={TABS.slice(0, readyCount)}>
        {TABS.map((name) => (
          <TabPages.Screen key={name} name={name} />
        ))}
      </TabPages>
      {isTablet ? <TabsHeader /> : null}
    </>
  );
}
