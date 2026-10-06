/**
 * Pure helper function to calculate threshold crossing state for unit testability
 */
export function calculateThresholdCrossing(
  dx: number,
  threshold: number,
  previouslyCrossed: boolean
): { shouldTrigger: boolean; nowCrossed: boolean } {
  const isPast = dx >= threshold;
  if (isPast && !previouslyCrossed) {
    return { shouldTrigger: true, nowCrossed: true };
  }
  if (!isPast && previouslyCrossed) {
    return { shouldTrigger: false, nowCrossed: false };
  }
  return { shouldTrigger: false, nowCrossed: previouslyCrossed };
}
