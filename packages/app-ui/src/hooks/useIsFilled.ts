import { useEffect, useState, useTransition } from "react";
import { useOverlayMoving } from "@repo/ui";

/**
 * For what takes long to build in a sheet: `false` until the sheet has stopped, and again whenever `contentKey` becomes
 * another one. Built on the way it would make the sheet halt.
 */
export function useIsFilled(contentKey: string | number = "") {
  const isMoving = useOverlayMoving();
  const [filledWith, setFilledWith] = useState(isMoving ? null : contentKey);
  const [, startTransition] = useTransition();
  useEffect(() => {
    if (!isMoving) startTransition(() => setFilledWith(contentKey));
  }, [contentKey, isMoving, startTransition]);
  return filledWith === contentKey;
}
