export type Dictionary = Record<string, unknown>;

/** Shared values and class instances only count as equal when they are the same object. */
const isPlain = (value: unknown): value is Dictionary =>
  typeof value === "object" &&
  value !== null &&
  !("value" in value) &&
  (Array.isArray(value) || Object.getPrototypeOf(value) === Object.prototype);

export function isSameMotion(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (!isPlain(a) || !isPlain(b) || Array.isArray(a) !== Array.isArray(b)) return false;
  const keys = Object.keys(a);
  return keys.length === Object.keys(b).length && keys.every((key) => key in b && isSameMotion(a[key], b[key]));
}
