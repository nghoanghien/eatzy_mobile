import React, { useEffect, useState, useTransition } from "react";
import { TabPages } from "@repo/app-ui";
import { FIRST_TAB, TABS } from "@/features/navigation/tabs";

/** The dashboard first gets the time to load and play its entrance. */
const FIRST_PRELOAD_MS = 1800;
const NEXT_PRELOAD_MS = 600;

/** The pages stay mounted, and those not opened yet are built one by one while the user looks at the first. */
export default function TabsLayout() {
  const [readyCount, setReadyCount] = useState(1);
  const [, startTransition] = useTransition();

  useEffect(() => {
    if (readyCount >= TABS.length) return;
    const timer = setTimeout(
      () => startTransition(() => setReadyCount((n) => n + 1)),
      readyCount === 1 ? FIRST_PRELOAD_MS : NEXT_PRELOAD_MS,
    );
    return () => clearTimeout(timer);
  }, [readyCount, startTransition]);

  return (
    <TabPages hasRail initialRouteName={FIRST_TAB} readyPages={TABS.slice(0, readyCount).map(({ id }) => id)}>
      {TABS.map(({ id }) => (
        <TabPages.Screen key={id} name={id} />
      ))}
    </TabPages>
  );
}
