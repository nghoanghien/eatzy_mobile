interface Spot {
  x: number;
  y: number;
}

/** The end of an axis: a round number at or above `value`, that `steps` also divides into round numbers. */
export function niceMax(value: number, steps: number) {
  const step = value / steps;
  if (step <= 1) return steps;
  const size = 10 ** Math.floor(Math.log10(step));
  const round = [1, 2, 2.5, 5, 10].find((n) => n * size >= step && (n * size) % 1 === 0) ?? 10;
  return round * size * steps;
}

/** Smooth line that never goes above or below its points: a day without orders stays at zero (web `monotone`). */
export function curveOf(spots: Spot[]) {
  const n = spots.length;
  if (n === 0) return "";
  if (n === 1) return `M${spots[0]!.x},${spots[0]!.y}`;
  const slopes = spots.slice(1).map((p, i) => (p.y - spots[i]!.y) / (p.x - spots[i]!.x));
  const tangents = spots.map((_, i) => {
    if (i === 0) return slopes[0]!;
    if (i === n - 1) return slopes[n - 2]!;
    const [a, b] = [slopes[i - 1]!, slopes[i]!];
    if (a * b <= 0) return 0;
    const mean = (a + b) / 2;
    return Math.sign(mean) * Math.min(Math.abs(mean), 3 * Math.abs(a), 3 * Math.abs(b));
  });
  const at = (value: number) => Math.round(value * 100) / 100;
  return spots.slice(1).reduce(
    (path, p, i) => {
      const from = spots[i]!;
      const third = (p.x - from.x) / 3;
      const first = `${at(from.x + third)},${at(from.y + tangents[i]! * third)}`;
      const second = `${at(p.x - third)},${at(p.y - tangents[i + 1]! * third)}`;
      return `${path}C${first} ${second} ${at(p.x)},${at(p.y)}`;
    },
    `M${at(spots[0]!.x)},${at(spots[0]!.y)}`,
  );
}

export const areaOf = (spots: Spot[], floor: number) =>
  spots.length ? `${curveOf(spots)}L${spots[spots.length - 1]!.x},${floor}L${spots[0]!.x},${floor}Z` : "";
