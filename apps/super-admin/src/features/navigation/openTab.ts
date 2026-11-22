import { router } from "expo-router";
import { tabTarget } from "@repo/app-ui";
import { useUIStore } from "@/store/uiStore";
import type { TabId } from "./tabs";

/** The page changes with the tap, on the native driver; the router follows a frame later. */
export function openTab(id: TabId) {
  if (tabTarget.get() === id) return;
  tabTarget.set(id);
  useUIStore.getState().setNavVisible(true);
  requestAnimationFrame(() => router.navigate(`/${id}`));
}
