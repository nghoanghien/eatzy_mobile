import { useEffect, useState } from "react";

/** What was tapped, at once, until `value` has followed: that comes with all that has to be built for it. */
export function useTapped<T>(value: T) {
  const [tapped, setTapped] = useState<{ value: T } | null>(null);
  useEffect(() => {
    if (tapped && Object.is(tapped.value, value)) setTapped(null);
  }, [tapped, value]);
  return [tapped ? tapped.value : value, (next: T) => setTapped({ value: next })] as const;
}
