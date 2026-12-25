import { useCallback } from "react";
import { router, useNavigationContainerRef } from "expo-router";
import { tabTarget } from "@repo/app-ui";

interface NavState {
  key?: string;
  type?: string;
  index?: number;
  routes: { name: string; state?: NavState }[];
}

export type TabPath = "/home" | "/current-orders" | "/order-history" | "/favorites" | "/profile";

const GROUPS = ["(protected)", "(normal)", "(tabs)"];

/**
 * Closes every page above the tabs. `router.dismissTo` cannot do it: the tabs do not know that action, and from
 * checkout it leaves the restaurant page in between.
 */
function useCloseAll() {
  const navigationRef = useNavigationContainerRef();
  return useCallback(() => {
    const stacks: string[] = [];
    let state: NavState | undefined = navigationRef.getRootState();
    while (state) {
      const group: NavState["routes"][number] | undefined = state.routes.find((r) => GROUPS.includes(r.name));
      if (state.type === "stack" && group && group === state.routes[0] && state.index && state.key)
        stacks.push(state.key);
      state = group?.state;
    }
    for (const target of stacks) navigationRef.dispatch({ type: "POP_TO_TOP", target });
  }, [navigationRef]);
}

/** Shows Home, with nothing over it. */
export function useGoHome() {
  const closeAll = useCloseAll();
  return useCallback(
    (params?: { recommend: "true" }) => {
      closeAll();
      router.navigate({ pathname: "/home", params });
    },
    [closeAll],
  );
}

/** Shows one of the tabs, with nothing over it. */
export function useGoTab() {
  const closeAll = useCloseAll();
  return useCallback(
    (path: TabPath) => {
      // It is there before the pages over it are gone
      tabTarget.set(path.slice(1));
      closeAll();
      router.navigate(path);
    },
    [closeAll],
  );
}
