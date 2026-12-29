import { useEffect, useRef } from "react";
import { AppState } from "react-native";
import { useIsPageVisible } from "../ui/pageVisibility";

/** Coming back to a page asks the server again, unless its rows have only just arrived. */
const JUST_NOW_MS = 3_000;
/** While somebody looks at the newest rows. */
const EVERY_MS = 15_000;
/** The first ones load without scrolling on a tall screen. Further down nobody waits for the newest rows. */
const MAX_PAGES = 3;

interface FreshList {
  /** 0 as long as there is nothing, which the query loads by itself. */
  dataUpdatedAt: number;
  /** Each of them is read again. */
  pageCount: number;
  refetch: (options: { cancelRefetch: boolean }) => Promise<unknown>;
  isEnabled?: boolean;
}

/** The pages of the tabs stay mounted, so a list on one of them never loads again by itself. */
export function useKeepFresh(list: FreshList) {
  // Read when the time comes: `refetch` stays the same function, so an effect that hangs on it keeps the first values
  const latest = useRef(list);
  latest.current = list;
  const isVisible = useIsPageVisible();
  useEffect(() => {
    if (!isVisible) return;
    const read = (maxAge: number) => {
      const { dataUpdatedAt, refetch, isEnabled = true } = latest.current;
      if (isEnabled && dataUpdatedAt > 0 && Date.now() - dataUpdatedAt > maxAge)
        void refetch({ cancelRefetch: false });
    };
    read(JUST_NOW_MS);
    const app = AppState.addEventListener("change", (state) => {
      if (state === "active") read(JUST_NOW_MS);
    });
    const timer = setInterval(() => {
      if (AppState.currentState === "active" && latest.current.pageCount <= MAX_PAGES) read(JUST_NOW_MS);
    }, EVERY_MS);
    return () => {
      app.remove();
      clearInterval(timer);
    };
  }, [isVisible]);
}
