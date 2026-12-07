import React, { useEffect, useState, useTransition } from "react";
import { TabPages } from "@repo/app-ui";
import { FIRST_TAB, TABS } from "@/features/navigation/tabs";

/** The map first gets the time to load. */
const FIRST_PRELOAD_MS = 1800;
const NEXT_PRELOAD_MS = 600;
/** The map goes on behind the menu of a tablet. */
const UNDER_RAIL = [FIRST_TAB];
const OTHERS = TABS.map(({ id }) => id).filter((id) => id !== FIRST_TAB);

/** The pages stay mounted, and those not opened yet are built one by one while the driver looks at the first. */
export default function TabsLayout() {
  const [readyCount, setReadyCount] = useState(0);
  const [, startTransition] = useTransition();

  useEffect(() => {
    if (readyCount >= OTHERS.length) return;
    const timer = setTimeout(
      () => startTransition(() => setReadyCount((n) => n + 1)),
      readyCount === 0 ? FIRST_PRELOAD_MS : NEXT_PRELOAD_MS,
    );
    return () => clearTimeout(timer);
  }, [readyCount, startTransition]);

  return (
    <TabPages
      hasRail
      underRail={UNDER_RAIL}
      initialRouteName={FIRST_TAB}
      readyPages={[FIRST_TAB, ...OTHERS.slice(0, readyCount)]}
    >
      {TABS.map(({ id }) => (
        <TabPages.Screen key={id} name={id} />
      ))}
    </TabPages>
  );
}
