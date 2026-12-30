/**
 * The part of the backend's filter language that the apps use: `~` and `~~` (contains), `:`, `!=`, `>=` or `>:`, `<=` or `<:`, `>`, `<`, `in [...]`, `is (not) null`, `and`, `or` and brackets, over paths such as `owner.isActive`.
 */
type Value = string | number | boolean;
export type Predicate = (row: unknown) => boolean;

const TOKEN = /\s*(?:'((?:[^'\\]|\\.)*)'|(>=|<=|>:|<:|!=|~~|[~:><()[\],])|([\w.%-]+))/y;

interface Token {
  kind: "text" | "mark" | "word";
  value: string;
}

function tokenize(source: string): Token[] {
  const tokens: Token[] = [];
  TOKEN.lastIndex = 0;
  while (TOKEN.lastIndex < source.trimEnd().length) {
    const at = TOKEN.lastIndex;
    const match = TOKEN.exec(source);
    if (!match) throw new SyntaxError(`Invalid filter at ${at}: ${source}`);
    if (match[1] !== undefined) tokens.push({ kind: "text", value: match[1].replace(/\\(.)/g, "$1") });
    else if (match[2] !== undefined) tokens.push({ kind: "mark", value: match[2] });
    else tokens.push({ kind: "word", value: match[3]! });
  }
  return tokens;
}

/** Without accents or capitals, so that "pho" finds "Phở". */
export const plain = (value: unknown) =>
  String(value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/gi, "d")
    .toLowerCase();

/** The backend filters on the columns of its tables, and an order keeps the names in columns of its own. */
const COLUMNS: Record<string, string> = {
  customerNameSnapshot: "customer.name",
  restaurantNameSnapshot: "restaurant.name",
};
/** The papers of a driver: `nationalIdStatus` in a filter is `national_id_status` in the answer. */
const snake = (key: string) => key.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`);

export const valueAt = (row: unknown, path: string): unknown =>
  (COLUMNS[path] ?? path).split(".").reduce<unknown>((value, key) => {
    const fields = value as Record<string, unknown> | null | undefined;
    return fields?.[key] ?? fields?.[snake(key)];
  }, row);

const TIME = /^\d{4}-\d\d-\d\d[\dT:.Z]*$/;
/** Times are compared as such, everything else as a number. */
const sizeOf = (value: unknown) => (typeof value === "string" && TIME.test(value) ? Date.parse(value) : Number(value));

export function compileFilter(source?: string | null): Predicate {
  if (!source?.trim()) return () => true;
  const tokens = tokenize(source);
  let at = 0;

  const is = (value: string) => tokens[at]?.kind !== "text" && tokens[at]?.value.toLowerCase() === value;
  const take = (value: string) => is(value) && ++at > 0;
  const expect = (value: string) => {
    if (!take(value)) throw new SyntaxError(`Expected ${value} in filter: ${source}`);
  };
  const literal = (): Value => {
    const token = tokens[at++];
    if (!token || token.kind === "mark") throw new SyntaxError(`Expected a value in filter: ${source}`);
    if (token.kind === "text") return token.value;
    if (token.value === "true" || token.value === "false") return token.value === "true";
    const number = Number(token.value);
    return Number.isNaN(number) ? token.value : number;
  };

  const either = (): Predicate => {
    const parts = [both()];
    while (take("or")) parts.push(both());
    return (row) => parts.some((part) => part(row));
  };
  const both = (): Predicate => {
    const parts = [term()];
    while (take("and")) parts.push(term());
    return (row) => parts.every((part) => part(row));
  };
  const term = (): Predicate => {
    if (take("(")) {
      const inner = either();
      expect(")");
      return inner;
    }
    const path = tokens[at++];
    if (path?.kind !== "word") throw new SyntaxError(`Expected a field in filter: ${source}`);
    if (take("is")) {
      const isNot = take("not");
      expect("null");
      return (row) => ((valueAt(row, path.value) ?? null) === null) !== isNot;
    }
    if (take("in")) {
      expect("[");
      const values: Value[] = [];
      while (!take("]")) {
        values.push(literal());
        take(",");
      }
      return (row) => values.some((value) => String(value) === String(valueAt(row, path.value)));
    }
    const operator = tokens[at++]?.value;
    const wanted = literal();
    return (row) => {
      const found = valueAt(row, path.value);
      switch (operator) {
        case "~":
        case "~~":
          return plain(found).includes(plain(wanted).replace(/^[*%]+|[*%]+$/g, ""));
        case ":":
          return String(found) === String(wanted);
        case "!=":
          return String(found) !== String(wanted);
        case ">=":
        case ">:":
          return sizeOf(found) >= sizeOf(wanted);
        case "<=":
        case "<:":
          return sizeOf(found) <= sizeOf(wanted);
        case ">":
          return sizeOf(found) > sizeOf(wanted);
        case "<":
          return sizeOf(found) < sizeOf(wanted);
        default:
          throw new SyntaxError(`Unknown operator ${operator} in filter: ${source}`);
      }
    };
  };

  const predicate = either();
  if (at < tokens.length) throw new SyntaxError(`Unexpected ${tokens[at]!.value} in filter: ${source}`);
  return predicate;
}

/** `field,asc` or `field,desc`. */
export function compareBy(sort?: string | null): (a: unknown, b: unknown) => number {
  // Like the server: "active,id,desc" sorts by both of them
  const paths = (sort ?? "").split(",").filter(Boolean);
  const direction = /^(asc|desc)$/i.test(paths.at(-1) ?? "") ? paths.pop() : "asc";
  const sign = direction?.toLowerCase() === "desc" ? -1 : 1;
  return (a, b) => {
    for (const path of paths) {
      const x = valueAt(a, path);
      const y = valueAt(b, path);
      if (x === y) continue;
      if (x === undefined || x === null) return 1;
      if (y === undefined || y === null) return -1;
      if (typeof x === "number" && typeof y === "number") return (x - y) * sign;
      const [left, right] = [String(x), String(y)];
      // Times need no alphabet: with it a phone took a quarter of a second for one page of orders
      if (TIME.test(left) && TIME.test(right)) return (left < right ? -1 : 1) * sign;
      return left.localeCompare(right, "vi") * sign;
    }
    return 0;
  };
}
