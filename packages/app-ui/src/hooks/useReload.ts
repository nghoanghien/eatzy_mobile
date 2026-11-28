import { useCallback, useRef, useState } from "react";

/** Long enough for the shapes to be seen as such, and not as a flicker. */
const AT_LEAST_MS = 500;

/** Loads a list again, and says so meanwhile: that is when its shapes take the place of the rows. */
export function useReload(refresh: () => Promise<unknown>) {
  const [isReloading, setIsReloading] = useState(false);
  const latest = useRef(refresh);
  latest.current = refresh;
  const reload = useCallback(async () => {
    setIsReloading(true);
    try {
      await Promise.all([latest.current(), new Promise((resolve) => setTimeout(resolve, AT_LEAST_MS))]);
    } finally {
      setIsReloading(false);
    }
  }, []);
  return { isReloading, reload };
}
