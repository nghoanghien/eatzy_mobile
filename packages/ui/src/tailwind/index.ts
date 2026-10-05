/**
 * NativeWind / Tailwind CSS utilities for Eatzy Mobile.
 * With NativeWind v4, components can use className="..." directly on React Native elements.
 */

export function cn(...classes: (string | undefined | null | false)[]): string {
  return classes.filter(Boolean).join(" ");
}

export default cn;
