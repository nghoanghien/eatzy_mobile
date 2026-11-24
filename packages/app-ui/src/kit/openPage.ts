import { router, type Href } from "expo-router";
import { tabTarget } from "..";
import { useNavStore } from "./navStore";

/** The page changes with the tap, on the native driver; the router follows a frame later. */
export function openPage(id: string) {
  if (tabTarget.get() === id) return;
  tabTarget.set(id);
  useNavStore.getState().setNavVisible(true);
  requestAnimationFrame(() => router.navigate(`/${id}` as Href));
}
