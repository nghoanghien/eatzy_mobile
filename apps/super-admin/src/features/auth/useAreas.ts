import { useCallback, useMemo } from "react";
import { useAuthStore } from "@repo/store";
import type { AdminArea } from "@repo/types";
import { areasOf } from "./access";

/** What the person who is signed in may do. The server decides; the app leaves out what it would turn down. */
export function useAreas() {
  // The profile is a new object each time the server is asked
  const known = useAuthStore((s) => areasOf(s.user).join());
  const areas = useMemo(() => known.split(",").filter(Boolean) as AdminArea[], [known]);
  const may = useCallback((area: AdminArea) => areas.includes(area), [areas]);
  return { areas, may };
}
