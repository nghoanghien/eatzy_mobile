import type { LoaderLook } from "@repo/app-ui";

/** A pin of the map and a helmet. */
export const LOADER_LOOK: LoaderLook = {
  name: [{ text: "Eatzy ", isGreen: true }, { text: "Driver" }],
  width: 34,
  height: 34,
  reach: 15,
  green:
    "M17 2C10.4 2 5.5 6.9 5.5 13.2 5.5 21.5 17 33 17 33s11.5-11.5 11.5-19.8C28.5 6.9 23.6 2 17 2Zm0 6.8a4.6 4.6 0 1 1 0 9.2 4.6 4.6 0 0 1 0-9.2Z",
  ink: "M17 5C9 5 3 11.2 3 19v6.5A3.5 3.5 0 0 0 6.5 29H15a3 3 0 0 0 3-3v-1.5h13.2c1.1 0 1.9-1 1.7-2.1C31.5 12.6 25.5 5 17 5Zm2 8.5c4 .5 7.2 2.8 8.9 6.5H18a2 2 0 0 1-2-2v-1.5a3 3 0 0 1 3-3Z",
};
