import type { LoaderLook } from "@repo/app-ui";

/** A shield and the bars of a chart. */
export const LOADER_LOOK: LoaderLook = {
  name: [{ text: "Eatzy ", isGreen: true }, { text: "Admin" }],
  width: 34,
  height: 34,
  reach: 15,
  green: "M17 2 5 6.5V16c0 7.5 5 13.3 12 16 7-2.7 12-8.5 12-16V6.5Zm5.6 10.3 1.9 1.9-8.7 8.7-5-5 1.9-1.9 3.1 3.1Z",
  ink: "M5.5 19h4a1.5 1.5 0 0 1 1.5 1.5v9A1.5 1.5 0 0 1 9.5 31h-4A1.5 1.5 0 0 1 4 29.5v-9A1.5 1.5 0 0 1 5.5 19ZM15 11h4a1.5 1.5 0 0 1 1.5 1.5v17A1.5 1.5 0 0 1 19 31h-4a1.5 1.5 0 0 1-1.5-1.5v-17A1.5 1.5 0 0 1 15 11Zm9.5-8h4A1.5 1.5 0 0 1 30 4.5v25a1.5 1.5 0 0 1-1.5 1.5h-4a1.5 1.5 0 0 1-1.5-1.5v-25A1.5 1.5 0 0 1 24.5 3Z",
};
