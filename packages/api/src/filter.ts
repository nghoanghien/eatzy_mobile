/** Building blocks of the backend's filter language. */

/** A text of the user's inside a filter: a quote in it must not end the text. */
export const quoted = (text: string) => `'${text.replace(/[\\']/g, "\\$&")}'`;

/** `field in ['A','B']`; nothing when nothing was chosen. */
export const oneOf = (field: string, values: string[] = []) =>
  values.length ? `${field} in [${values.map(quoted).join(",")}]` : "";

/** Any of these fields contains the text, whatever the capitals: `~` alone would look at them. */
export const contains = (fields: string[], text: string) => {
  const wanted = text.trim();
  return wanted ? either(fields.map((field) => `${field} ~~ ${quoted(wanted)}`)) : "";
};

const join = (word: "and" | "or", parts: string[]) => {
  const used = parts.filter(Boolean);
  return used.length > 1 ? `(${used.join(` ${word} `)})` : (used[0] ?? "");
};

export const either = (parts: string[]) => join("or", parts);
/** `undefined` rather than an empty filter, so that it is not sent. */
export const all = (parts: string[]) => parts.filter(Boolean).join(" and ") || undefined;
