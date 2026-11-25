import { openPage } from "@repo/app-ui/kit";
import type { TabId } from "./tabs";

export const openTab = (id: TabId) => openPage(id);
