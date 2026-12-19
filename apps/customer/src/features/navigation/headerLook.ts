import { tabTarget } from "@repo/app-ui";

/** The page over the tabs, if there is one. */
type Cover = "restaurant" | "messages" | "page" | null;
/** `list`: Home with its list of restaurants. `account`: the profile, which leads back. `tab`: every other page. */
export type TabLook = "home" | "list" | "account" | "tab";
export type HeaderLook = TabLook | "restaurant" | "messages";

export const TAB_LOOKS: TabLook[] = ["home", "list", "account", "tab"];

export function coverOf(pathname: string): Cover {
  if (pathname.startsWith("/restaurants/")) return "restaurant";
  if (pathname.startsWith("/messages")) return "messages";
  return pathname.includes("/review") ? "page" : null;
}

let isList = false;

function lookNow(): TabLook {
  const tab = tabTarget.get();
  if (tab === "home") return isList ? "list" : "home";
  return tab === "profile" ? "account" : "tab";
}

let look = lookNow();
const listeners = new Set<(look: TabLook) => void>();

function update() {
  const next = lookNow();
  if (next === look) return;
  look = next;
  listeners.forEach((listener) => listener(next));
}
tabTarget.subscribe(update);

/**
 * What the bar at the top of the tabs looks like on a tablet. Apart from React: the bar changes together with the page,
 * and not once everything around it has been rendered as well. A page over the tabs brings its own bar.
 */
export const headerLook = {
  get: () => look,
  setIsList(next: boolean) {
    isList = next;
    update();
  },
  subscribe(listener: (look: TabLook) => void) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
};
