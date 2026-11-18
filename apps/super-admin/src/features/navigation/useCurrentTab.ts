import { useEffect, useState } from "react";
import { tabTarget } from "@repo/app-ui";

/** The tab that is on screen, or on its way there. */
export function useCurrentTab() {
  const [tab, setTab] = useState(tabTarget.get);
  useEffect(() => {
    setTab(tabTarget.get());
    return tabTarget.subscribe(setTab);
  }, []);
  return tab;
}
