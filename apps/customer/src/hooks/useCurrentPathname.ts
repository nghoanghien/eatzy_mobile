import { useEffect, useReducer } from "react";
import { useNavigationContainerRef, usePathname } from "expo-router";

/**
 * `usePathname` that also re-reads the path after every navigation event.
 * expo-router 4 can skip that update when a nested stack mounts during a redirect: opening the app with a
 * saved session left the layout on "/favorites" (first route in the group) while Home was on screen.
 */
export function useCurrentPathname(): string {
  const [, refresh] = useReducer((n: number) => n + 1, 0);
  const navigationRef = useNavigationContainerRef();

  useEffect(() => {
    refresh();
    return navigationRef.addListener("state", refresh);
  }, [navigationRef]);

  return usePathname();
}
