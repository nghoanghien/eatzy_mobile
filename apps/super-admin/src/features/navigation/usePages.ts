import { useMemo } from "react";
import { useAreas } from "@/features/auth/useAreas";
import { pagesOf } from "./pages";

/** The pages of the admin who is signed in, never none. The app opens with the first one. */
export function usePages() {
  const { areas } = useAreas();
  return useMemo(() => {
    const pages = pagesOf(areas);
    return { pages, first: pages[0]! };
  }, [areas]);
}
