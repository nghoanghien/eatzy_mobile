import { createContext, useContext } from "react";
import { useOverlayClosing, useOverlayMoving } from "@repo/ui";

/** `false` inside a tab that is mounted but not the one on screen. */
export const PageVisibleContext = createContext(true);

export const useIsPageVisible = () => useContext(PageVisibleContext);

/**
 * `true` when an endless animation has nobody to see it (a page or sheet that is only kept ready), or would hold up
 * the sheet it is in while that slides.
 */
export function useIsLoopPaused() {
  const isClosed = useOverlayClosing();
  const isMoving = useOverlayMoving();
  return !useIsPageVisible() || isClosed || isMoving;
}
