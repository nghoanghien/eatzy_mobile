const HOUR = 3_600_000;
const pad = (n: number) => String(n).padStart(2, "0");

/** `1.234.567` */
export const thousands = (value: number) =>
  Math.round(value)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ".");

/** `1 store`, `24 stores` */
export const count = (n: number, noun: string, plural = `${noun}s`) => `${thousands(n)} ${n === 1 ? noun : plural}`;

export const vnd = (value?: number | null) => `${thousands(value ?? 0)}đ`;

/** With its sign, for money that moves. */
export const signedVnd = (value: number) => `${value > 0 ? "+" : ""}${vnd(value)}`;

/** `1.2B`, `12.5M`, `45k`: for large figures and the axes of charts. */
export function shortVnd(value?: number | null) {
  const n = value ?? 0;
  const size = Math.abs(n);
  const [unit, by] = size >= 1e9 ? ["B", 1e9] : size >= 1e6 ? ["M", 1e6] : size >= 1e3 ? ["k", 1e3] : ["", 1];
  return `${(n / by).toFixed(size >= 1e6 && size / by < 100 ? 1 : 0).replace(/\.0$/, "")}${unit}`;
}

const parse = (value?: string | null) => {
  const date = value ? new Date(value) : null;
  return date && !Number.isNaN(date.getTime()) ? date : null;
};

/** Brand and model of a vehicle. Many models are saved with their brand in front already. */
export function vehicleName(brand?: string | null, model?: string | null) {
  const [first, second] = [brand?.trim() ?? "", model?.trim() ?? ""];
  if (!first || second.toLowerCase().startsWith(first.toLowerCase())) return second;
  return `${first} ${second}`.trim();
}

export function dateOf(value?: string | null, empty = "--") {
  const d = parse(value);
  return d ? `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}` : empty;
}

export function timeOf(value?: string | null, empty = "--") {
  const d = parse(value);
  return d ? `${pad(d.getHours())}:${pad(d.getMinutes())}` : empty;
}

export const dateTimeOf = (value?: string | null, empty = "--") =>
  parse(value) ? `${timeOf(value)} · ${dateOf(value)}` : empty;

export function ago(value: string, now = Date.now()) {
  const minutes = Math.max(0, Math.round((now - Date.parse(value)) / 60_000));
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;
  if (minutes < 24 * 60) return `${count(Math.floor(minutes / 60), "hour")} ago`;
  const days = Math.floor((now - Date.parse(value)) / (24 * HOUR));
  return days < 30 ? `${count(days, "day")} ago` : dateOf(value);
}

/** `TX-000123` */
export const referenceOf = (id: number) => `TX-${String(id).padStart(6, "0")}`;
