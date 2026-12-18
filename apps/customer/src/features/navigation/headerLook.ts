import { tabTarget } from "@repo/app-ui";

/** The page over the tabs, if there is one. */
type Cover = "restaurant" | "messages" | "page" | null;
/** `list`: Home with its list of restaurants. `tab`: every other page. */
export type HeaderLook = "home" | "list" | "tab" | "restaurant" | "messages";

export const HEADER_LOOKS: HeaderLook[] = ["home", "list", "tab", "restaurant", "messages"];

export function coverOf(pathname: string): Cover {
  if (pathname.startsWith("/restaurants/")) return "restaurant";
  if (pathname.startsWith("/messages")) return "messages";
  return pathname.includes("/review") ? "page" : null;
}

let cover: Cover = null;
let isList = false;

function lookNow(): HeaderLook {
  if (cover) return cover === "page" ? "tab" : cover;
  if (tabTarget.get() !== "home") return "tab";
  return isList ? "list" : "home";
}

let look = lookNow();
const listeners = new Set<(look: HeaderLook) => void>();

function update() {
  const next = lookNow();
  if (next === look) return;
  look = next;
  listeners.forEach((listener) => listener(next));
}
tabTarget.subscribe(update);

/**
 * What the bar at the top of a tablet looks like. Apart from React: the bar changes together with the page, and not once
 * everything around it has been rendered as well.
 */
export const headerLook = {
  get: () => look,
  setCover(next: Cover) {
    cover = next;
    update();
  },
  setIsList(next: boolean) {
    isList = next;
    update();
  },
  subscribe(listener: (look: HeaderLook) => void) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
};
