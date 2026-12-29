import { openPage } from "@repo/app-ui/kit";
import type { PageId } from "./pages";

export const openTab = (id: PageId) => openPage(id);
