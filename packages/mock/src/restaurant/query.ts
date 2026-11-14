// URL parsing without DOM URLSearchParams (not implemented by the native runtime).
export type ParsedQuery = Record<string, string | string[] | null | undefined>;
function parseUrl(url: string) {
  const index = url.indexOf("?");
  const query: ParsedQuery = {};
  const decode = (text: string) => decodeURIComponent(text.replace(/\+/g, " "));
  for (const part of (index < 0 ? "" : url.slice(index + 1)).split("&")) {
    if (!part) continue;
    const split = part.indexOf("="),
      key = decode(split < 0 ? part : part.slice(0, split)),
      value = split < 0 ? null : decode(part.slice(split + 1));
    const old = query[key];
    query[key] =
      old === undefined
        ? value
        : [...(Array.isArray(old) ? old : [old ?? ""]), value ?? ""];
  }
  return { url: index < 0 ? url : url.slice(0, index), query };
}
export default { parseUrl };
