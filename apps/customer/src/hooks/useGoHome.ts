import { useCallback } from "react";
import { router, useNavigationContainerRef } from "expo-router";

interface NavState {
  key?: string;
  type?: string;
  index?: number;
  routes: { name: string; state?: NavState }[];
}

const GROUPS = ["(protected)", "(normal)", "(tabs)"];

/**
 * Closes every page above the tabs and shows Home. `router.dismissTo` cannot do it: the tabs do not know that
 * action, and from checkout it leaves the restaurant page in between.
 */
export function useGoHome() {
  const navigationRef = useNavigationContainerRef();
  return useCallback(
    (params?: { recommend: "true" }) => {
      const stacks: string[] = [];
      let state: NavState | undefined = navigationRef.getRootState();
      while (state) {
        const group: NavState["routes"][number] | undefined = state.routes.find((r) => GROUPS.includes(r.name));
        if (state.type === "stack" && group && group === state.routes[0] && state.index && state.key)
          stacks.push(state.key);
        state = group?.state;
      }
      for (const target of stacks) navigationRef.dispatch({ type: "POP_TO_TOP", target });
      router.navigate({ pathname: "/home", params });
    },
    [navigationRef],
  );
}
