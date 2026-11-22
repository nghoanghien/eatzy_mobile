import React, { forwardRef, useRef, type ComponentType } from "react";
import { isSameMotion, type Dictionary } from "./motion-utils/isSameMotion";

const MOTION_PROPS = ["from", "animate", "exit", "transition", "exitTransition"] as const;

/**
 * Moti starts its animation over whenever `animate`, `transition`... are new objects, which is on every render as
 * they are written inline. That costs over 10 ms each on a slow phone, so a page that rendered again froze.
 * This hands the previous objects back for as long as their content stays the same.
 */
export function withStableMotion<C extends ComponentType<any>>(Component: C, displayName: string): C {
  const Target = Component as ComponentType<any>;
  const Stable = forwardRef<unknown, Dictionary>(function StableMotion(props, ref) {
    const previous = useRef<Dictionary>({}).current;
    const stable: Dictionary = {};
    for (const name of MOTION_PROPS) {
      if (!(name in props)) continue;
      if (!isSameMotion(previous[name], props[name])) previous[name] = props[name];
      stable[name] = previous[name];
    }
    return <Target {...props} {...stable} ref={ref} />;
  });
  Stable.displayName = displayName;
  return Stable as unknown as C;
}
