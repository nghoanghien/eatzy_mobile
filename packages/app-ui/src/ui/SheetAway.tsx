import React, { useEffect, useMemo, useRef } from "react";
import type { StyleProp, ViewStyle } from "react-native";
import { MotiView, useOverlayClosing, useOverlayMoving } from "@repo/ui";

// For sheets that stay mounted: what the web gets by mounting them anew with every visit

/** `true` while the sheet around the component is out of sight. */
export function useSheetAway() {
  const isClosing = useOverlayClosing();
  const isMoving = useOverlayMoving();
  return isClosing && !isMoving;
}

interface OnSheetAwayProps {
  onAway: () => void;
  /** Also runs `onAway` when this changes while the sheet is out of sight. */
  version?: string;
}

/** Runs `onAway` when the sheet is out of sight, without the sheet itself rendering for it. */
export function OnSheetAway({ onAway, version }: OnSheetAwayProps) {
  const isAway = useSheetAway();
  const latest = useRef(onAway);
  latest.current = onAway;
  useEffect(() => {
    if (isAway) latest.current();
  }, [isAway, version]);
  return null;
}

interface Frame {
  opacity?: number;
  scale?: number;
  translateX?: number;
  translateY?: number;
}

interface SheetEntranceProps {
  from: Frame;
  transition?: React.ComponentProps<typeof MotiView>["transition"];
  className?: string;
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
}

const AT_ONCE = { type: "timing", duration: 0 } as const;

/** Moves its content into place each time the sheet opens. */
export function SheetEntrance({ from, transition, ...rest }: SheetEntranceProps) {
  const isAway = useSheetAway();
  const inPlace = useMemo(
    () => Object.fromEntries(Object.keys(from).map((key) => [key, key === "opacity" || key === "scale" ? 1 : 0])),
    [from],
  );
  return (
    <MotiView from={from} animate={isAway ? from : inPlace} transition={isAway ? AT_ONCE : transition} {...rest} />
  );
}
