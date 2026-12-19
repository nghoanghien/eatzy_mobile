import React, { useEffect, useState, useTransition } from "react";
import { TabPages, useIsTablet } from "@repo/app-ui";
import { TabsHeader } from "@/features/navigation/components/TabletHeader";

const TABS = ["home", "favorites", "order-history", "profile"] as const;
/** Home first gets the time to load and play its entrance. */
const FIRST_PRELOAD_MS = 1800;
const NEXT_PRELOAD_MS = 700;

/**
 * The pages of the bottom bar. They stay mounted, and the ones not opened yet are built while the user looks at
 * Home: building a page on the tap itself took over a second, with nothing on screen to answer the tap.
 */
export default function TabsLayout() {
  const [readyCount, setReadyCount] = useState(1);
  const [, startTransition] = useTransition();
  const isTablet = useIsTablet();

  useEffect(() => {
    if (readyCount >= TABS.length) return;
    const timer = setTimeout(
      () => startTransition(() => setReadyCount((n) => n + 1)),
      readyCount === 1 ? FIRST_PRELOAD_MS : NEXT_PRELOAD_MS,
    );
    return () => clearTimeout(timer);
  }, [readyCount, startTransition]);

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
